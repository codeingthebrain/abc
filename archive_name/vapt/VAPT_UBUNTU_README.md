# VAPT CLI — Ubuntu setup

## Folder layout

```text
vapt/
├── vapt.py              # Unified CLI; put the supplied script here
├── exploit.csv           # Your existing file (not provided in this upload)
├── pass                  # Your existing file; kept untouched
├── feed/                 # Your existing NVD JSON feeds (not provided)
│   └── ...
└── results/              # Created automatically
    └── scan_result.json
```

Only `vapt.py` is needed as the entry point. Your uploaded `networkscan.py` and `xploit.py` can be kept separately as originals; the provided `vapt.py` does not import them.

## Install on Ubuntu

```bash
sudo apt update
sudo apt install -y nmap python3-venv
cd /path/to/vapt
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install packaging
```

The script uses `nmap` for service/version discovery. Its optional `vulners` NSE script is **not guaranteed** to be bundled with Nmap. If that script is missing, the scanner falls back to ordinary service/version detection and locally stored NVD feeds. Use `--no-vulners` to omit NSE lookup from the start. Vulners NSE, when enabled, may make external lookups.

## Run

Scan only networks you own or are authorized to assess.

```bash
python3 vapt.py 10.10.10.0/24 --scan-only --no-vulners
```

The default report path is `results/scan_result.json`. Other options:

```bash
python3 vapt.py 10.10.10.0/24 --scan-only
python3 vapt.py --help
```

Relative feed, CSV, XML, and output paths resolve under the directory containing `vapt.py`, not the shell's current directory. Set `FEED_DIR` and `EXPLOIT_DATA` environment variables if using non-default paths.

## Run from the IDS dashboard

Start the IDS backend and frontend as described in the project README, then deploy the project cyber range from the IDS page. On the VAPT page, enter a scan name and select **Start Scan**. The backend discovers active `clab-cyberlab-host*` containers, scans only those project-lab IPs, and saves the scan-only report to `results/scan_result.json`. The page refreshes with the saved report when the scan completes.

The dashboard action deliberately passes `--scan-only --no-vulners`; it does not run Metasploit or make external Vulners lookups. Do not expose the development backend to untrusted networks.

## What the unified scanner does

1. Runs Nmap with service/version detection (`-sV`) and optional Vulners NSE script.
2. Parses returned Nmap XML to find live hosts, open ports, service/version/CPE information.
3. Uses the highest-scoring structured Vulners result per service, where available.
4. If no Vulners result was found, looks up the first matched CVE in local NVD JSON feeds (NVD API 2.x `vulnerabilities` structure).
5. Correlates the detected CVE with `exploit.csv` (or the original JSON-based `exploits` format) without executing exploit modules or payloads.
6. Saves the report as JSON.

**Differences from the original programs:** This script is CLI-first instead of running two Flask HTTP servers. Automated Metasploit execution, password guessing, session creation, and payload fallback are deliberately not connected to subnet scanning. The `pass` file is not opened or modified.

**Matching limitations:** The script retains the original single-vulnerability-per-service reporting convention. A positive CPE match is a *possible* vulnerability, not proof of exploitability, and absence of findings does not certify safety. The `exploit.csv` format was not provided, so the parser generically recognizes CVE strings in CSV fields; matching against your specific file needs confirmation. The unprovided local feed format also needs confirmation.
