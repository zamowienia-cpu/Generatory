"""Publish the tracked contents of generatory to its existing OVH directory via SFTP."""

from base64 import b64encode
from hashlib import sha256
from hmac import compare_digest
import os
from pathlib import Path, PurePosixPath
import re
import socket
import subprocess
from urllib.request import Request, urlopen
from uuid import uuid4

import paramiko


REPOSITORY = Path(__file__).resolve().parents[2]


def required(name):
    value = os.environ.get(name, "")
    if not value:
        raise ValueError(f"Uzupełnij {name} w ustawieniach GitHub Actions.")
    return value


def target_directory():
    value = required("OVH_FTP_DIR")
    path = PurePosixPath(value)
    if value != "." and (path.name != "generatory" or ".." in path.parts or path.anchor == "//"):
        raise ValueError("OVH_FTP_DIR musi wskazywać katalog generatory lub mieć wartość . dla konta ograniczonego do generatorów.")
    if not re.fullmatch(r"[a-zA-Z0-9._/-]+", value):
        raise ValueError("OVH_FTP_DIR zawiera nieobsługiwane znaki.")
    return str(path)


def tracked_files():
    raw = subprocess.check_output(["git", "ls-files", "-z", "--", "generatory/"], cwd=REPOSITORY)
    paths = [Path(os.fsdecode(path)) for path in raw.split(b"\0") if path]
    for path in paths:
        source = REPOSITORY / path
        if not source.is_file() or source.is_symlink() or any(
            not re.fullmatch(r"[a-zA-Z0-9._-]+", part) for part in path.parts
        ):
            raise ValueError(f"Nieobsługiwana ścieżka w katalogu generatory: {path}")
    return sorted(paths, key=lambda path: (path == Path("generatory/index.html"), path.suffix == ".html", path))


def destination(sftp, directory):
    # Confirm the public URL maps to this directory before replacing anything.
    try:
        names = sftp.listdir(directory)
    except FileNotFoundError:
        if directory != "www/generatory":
            raise
        # A restricted OVH account can already be rooted in www/generatory.
        print("Brak ścieżki www/generatory. Sprawdzam katalog startowy konta.")
        directory = "."
        names = sftp.listdir(directory)
    if "index.html" in names:
        with sftp.open(str(PurePosixPath(directory, "index.html")), "rb") as current:
            if b'data-project="ff-generatory"' not in current.read(4096):
                raise ValueError("Istniejąca strona nie należy do projektu Generatory.")
    elif names:
        raise ValueError("Pierwsze wdrożenie wymaga pustego katalogu generatory.")
    token = uuid4().hex
    filename = f"ff-check-{token}.txt"
    probe = str(PurePosixPath(directory, filename))
    with sftp.open(probe, "wx") as stream:
        stream.write(token.encode())
    try:
        url = f"https://fajnafabryka.pl/generatory/{filename}"
        with urlopen(url, timeout=20) as response:
            if response.geturl() != url or response.read(33) != token.encode():
                raise ValueError("Katalog SFTP nie odpowiada adresowi /generatory/.")
    finally:
        sftp.remove(probe)
    return directory


def upload(sftp, root, local):
    remote = PurePosixPath(root, local.relative_to("generatory").as_posix())
    parent = PurePosixPath(root)
    for part in local.relative_to("generatory").parts[:-1]:
        parent /= part
        try:
            sftp.stat(str(parent))
        except FileNotFoundError:
            sftp.mkdir(str(parent))
    temporary = remote.with_name(f".ff-upload-{uuid4().hex}.tmp")
    try:
        sftp.put(str(REPOSITORY / local), str(temporary))
        try:
            sftp.posix_rename(str(temporary), str(remote))
        except OSError as error:
            if "unsupported" not in str(error).lower() and "not supported" not in str(error).lower():
                raise
            sftp.rename(str(temporary), str(remote))
    except OSError:
        try:
            sftp.remove(str(temporary))
        except OSError:
            pass
        raise
    print(f"Wgrano {local.relative_to('generatory')}")


def fingerprint(key):
    return "SHA256:" + b64encode(sha256(key.asbytes()).digest()).decode("ascii").rstrip("=")


def verify_site(expected):
    revision = os.environ.get("GITHUB_SHA", uuid4().hex)
    request = Request(f"https://fajnafabryka.pl/generatory/index.html?deploy={revision}", headers={"Cache-Control": "no-cache"})
    with urlopen(request, timeout=20) as response:
        if response.read(len(expected) + 1) != expected:
            raise ValueError("Pliki wgrano, ale publiczna strona zwraca inną wersję. Sprawdź katalog FTP i pamięć podręczną OVH.")
    print("Publiczna strona zwróciła wdrożony plik index.html.")


def main():
    directory = target_directory()
    host = required("OVH_FTP_HOST")
    user = required("OVH_FTP_USER")
    password = required("OVH_FTP_PASSWORD")
    port = int(os.environ.get("OVH_SFTP_PORT") or "22")
    if not re.fullmatch(r"[a-zA-Z0-9.-]+", host) or not 1 <= port <= 65535:
        raise ValueError("Podaj samą nazwę serwera SFTP i prawidłowy port.")
    files = tracked_files()
    index = Path("generatory/index.html")
    if index not in files:
        raise ValueError("Brakuje pliku generatory/index.html w repozytorium.")
    expected = (REPOSITORY / index).read_bytes()
    with socket.create_connection((host, port), timeout=15) as connection:
        with paramiko.Transport(connection) as transport:
            transport.start_client(timeout=15)
            observed = fingerprint(transport.get_remote_server_key())
            trusted = os.environ.get("OVH_SFTP_FINGERPRINT", "").strip()
            if not trusted:
                raise ValueError(f"Odcisk klucza zgłoszony przez serwer: {observed}. "
                                 "Porównaj z zaufanym odciskiem OVH i ustaw OVH_SFTP_FINGERPRINT.")
            if not compare_digest(observed, trusted):
                raise ValueError(f"Klucz serwera SFTP nie jest zgodny z OVH_SFTP_FINGERPRINT. Odczytano {observed}.")
            transport.auth_password(user, password)
            with paramiko.SFTPClient.from_transport(transport) as sftp:
                sftp.get_channel().settimeout(30)
                root = destination(sftp, directory)
                for path in files:
                    try:
                        upload(sftp, root, path)
                    except OSError as error:
                        raise ValueError(f"Błąd zapisu {path}: {error}") from error
    verify_site(expected)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, EOFError, paramiko.SSHException) as error:
        raise SystemExit(f"Wdrożenie przerwane: {error}") from None
