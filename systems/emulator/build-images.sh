#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

if ! docker info >/dev/null 2>&1; then
  echo "[!] Cannot access the Docker daemon as user '$(id -un)'." >&2
  if [[ -S /var/run/docker.sock ]]; then
    socket_group="$(stat -c '%G' /var/run/docker.sock)"
    if ! id -nG | tr ' ' '\n' | grep -Fxq "$socket_group"; then
      if getent group "$socket_group" | cut -d: -f4 | tr ',' '\n' | grep -Fxq "$(id -un)"; then
        echo "[!] This account is already a member of '$socket_group', but this process has not picked up the new group." >&2
        echo "[!] Stop and restart the backend from a refreshed login session." >&2
        echo "[!] Sign out and back in, or run 'newgrp $socket_group' and start the backend from that shell." >&2
        exit 1
      fi
    fi
    echo "[!] Docker socket group is '$socket_group', which is not an active group for this user." >&2
    echo "[!] Ask an administrator to run: sudo usermod -aG $socket_group $(id -un)" >&2
    echo "[!] Then sign out and back in, restart the backend, and retry." >&2
    echo "[!] Membership in the Docker group grants root-equivalent access." >&2
    exit 1
  fi
  echo "[!] Ensure Docker is running and this user can access its configured socket." >&2
  exit 1
fi

# Image name -> build context folder
declare -A CONTEXT=(
  [vuln-ssh]=ssh-host
  [vuln-ftp]=ftp-host
  [vuln-web]=web-host
  [vuln-smbd]=smbd-host
)

# Determine which images are actually needed.
# Optional first arg: topology yml. When given, build only the images it references.
TOPOLOGY="${1:-}"
NEEDED=()
if [[ -n "$TOPOLOGY" && -f "$TOPOLOGY" ]]; then
  mapfile -t NEEDED < <(grep -oP 'image:\s*\K\S+' "$TOPOLOGY" | sort -u)
  echo "[+] Topology $TOPOLOGY references: ${NEEDED[*]}"
else
  NEEDED=(vuln-ssh vuln-ftp vuln-web vuln-smbd)
  echo "[+] No topology provided — building all images: ${NEEDED[*]}"
fi

build_image() {
  local image="$1"
  local ctx="${CONTEXT[$image]:-}"
  if [[ -z "$ctx" ]]; then
    echo "[!] No build context for image $image" >&2
    return 1
  fi
  local dockerfile="$SCRIPT_DIR/$ctx/Dockerfile"
  if [[ ! -f "$dockerfile" ]]; then
    echo "[!] Dockerfile not found: $dockerfile" >&2
    return 1
  fi
  # Skip images that are already built locally.
  if docker images -q "$image:latest" >/dev/null 2>&1; then
    echo "[+] $image:latest already present — skipping build"
    return 0
  fi
  echo "[+] Building local image $image:latest"
  docker build --tag "$image:latest" --file "$dockerfile" "$SCRIPT_DIR/$ctx" >/tmp/build_${image}.log 2>&1
}

# Build missing images in parallel.
pids=()
for image in "${NEEDED[@]}"; do
  build_image "$image" &
  pids+=($!)
done

fail=0
for pid in "${pids[@]}"; do
  if ! wait "$pid"; then
    fail=1
  fi
done

if [[ $fail -ne 0 ]]; then
  echo "[!] One or more image builds failed. See /tmp/build_*.log" >&2
  exit 1
fi

echo "[+] All required Containerlab images are ready."
