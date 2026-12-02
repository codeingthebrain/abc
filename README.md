# Intrusion Detection System (IDS)

A full-stack Intrusion Detection System (IDS) featuring a Flask backend, React + Vite frontend, machine learning detectors, and live network traffic monitoring.

## 📦 Project Overview

| Component | Technology | Port | Access URL |
|---|---|---:|---|
| Backend | Python + Flask | 8000 | http://localhost:8000 |
| Frontend | React + Vite | 5173 | http://localhost:5173 |
| ML Detectors | Python + Scikit-learn | — | Background service |
| Traffic Monitor | Scapy + PSUtil | — | Background service |

**Main Dashboard:** http://localhost:5173

## ✅ Prerequisites

Make sure the following tools are installed:

- Python 3.9 or later
- Node.js 18 or later
- npm
- pip
- Git (optional)

Verify the installations:

```bash
python3 --version
node --version
npm --version
pip --version
```

## 🚀 Installation and Execution

### Step 1: Start the Backend

Open Terminal 1:

```bash
cd /home/boss/Desktop/IDS_NEW/backend
```

Create a Python virtual environment (first-time setup):

```bash
python3 -m venv venv
```

Activate the virtual environment:

```bash
source venv/bin/activate
```

Install the initial backend dependencies:

```bash
pip install flask flask-cors python-dotenv
```

Start the Flask backend:

```bash
python3 app.py
```

**Expected Output:**

```text
============================================================
  IDS BACKEND API SERVER
  Environment: development
  CORS Origins: *
============================================================
  Development URL   : http://localhost:8000
  API Index         : http://localhost:8000/
============================================================
 * Running on http://localhost:8000
```

**Verify Backend Status:**

Open another terminal and execute:

```bash
curl http://localhost:8000/api/status
```

A JSON response should be returned if the API is running successfully.

Keep Terminal 1 running.

### Step 2: Start the Frontend

Open Terminal 2:

```bash
cd /home/boss/Desktop/IDS_NEW/frontend
```

Install frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

**Expected Output:**

```text
VITE ready

Local: http://localhost:5173/
```

Keep Terminal 2 running.

### Step 3: Start Live Traffic Monitoring (Optional)

To enable live network traffic monitoring, open Terminal 3:

```bash
cd /home/boss/Desktop/IDS_NEW/systems
```

Create and activate a virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install scapy psutil numpy
```

Start the traffic monitoring script:

```bash
python3 live-traffic-monitor.py
```

**Note:** Verify the exact script filename in your repository before execution. Run with appropriate permissions if packet capture requires elevated privileges.

### Step 4: Start the Machine Learning Detector (Optional)

Open Terminal 4:

```bash
cd /home/boss/Desktop/IDS_NEW/systems/ML
```

Create and activate a virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install pandas scikit-learn
```

Start the port scan detection module:

```bash
python3 Portscan-Detection.py
```

**Note:** The detector must be configured to communicate with the backend or its data pipeline for results to appear on the dashboard.



cd /home/boss/Desktop/IDS_NEW/archive_name/vapt
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install packaging
python3 vapt.py <your-authorized-lab-target> --scan-only

## 🎯 Access the IDS Dashboard

Once the backend and frontend servers are running, open your browser.

### Main Application

**http://localhost:5173**

### Backend API

**http://localhost:8000**

### Backend Status Check

```bash
curl http://localhost:8000/api/status
```

## 📊 Dashboard Features

The IDS dashboard provides the following monitoring panels:

| Feature | Description |
|---|---|
| Agent Feed | Displays agent activities and messages |
| Packet Monitor | Displays network packet information |
| Attack Timeline | Visualizes detected attack events |
| Metrics | Displays IDS monitoring statistics |
| Live Alerts | Displays security alerts when connected to the detection pipeline |

### Verify API Communication

1. Open the IDS dashboard.
2. Press `F12` to open Developer Tools.
3. Navigate to the **Network** tab.
4. Check API requests such as:

```text
/api/alerts
/api/traffic/live
/api/agent/messages
/api/status
```

5. Verify successful HTTP responses and inspect the returned JSON data.

## 🛑 Stopping the Application

Press `Ctrl + C` in each terminal to stop the corresponding service.

Alternatively, stop the backend:

```bash
lsof -i :8000
```

Stop the frontend:

```bash
lsof -i :5173
```

To terminate the processes using these ports:

```bash
kill $(lsof -t -i:8000) 2>/dev/null
kill $(lsof -t -i:5173) 2>/dev/null
```

## 🔧 Troubleshooting

| Issue | Possible Solution |
|---|---|
| Backend fails to start | Activate the correct Python virtual environment and check missing dependencies. |
| Frontend fails to start | Run `npm install` inside the frontend directory. |
| CORS errors | Verify the backend CORS configuration and allowed frontend origin. |
| API requests fail | Confirm Flask is running on port 8000. |
| Dashboard displays no data | Verify that the traffic monitor and ML detector are running and integrated with the backend. |
| Port already in use | Identify and stop the process occupying the required port. |
| Packet capture permission denied | Configure appropriate Linux packet-capture permissions. |

## 📁 One-Command Starter Script

The project includes an interactive startup script:

```bash
cd /home/boss/Desktop/IDS_NEW
```

Run:

```bash
chmod +x START_SERVERS.sh
./START_SERVERS.sh
```

The script provides options to start the backend, frontend, or both, depending on its implementation.

## 📂 Project Structure

```text
IDS_NEW/
│
├── backend/
│   └── app.py
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── systems/
│   ├── live-traffic-monitor.py
│   └── ML/
│       └── Portscan-Detection.py
│
└── START_SERVERS.sh
```

*Note: This is a simplified project structure. Actual filenames and directories may differ.*

## 🌐 Application URLs

| Service | URL |
|---|---|
| IDS Dashboard | http://localhost:5173 |
| Flask Backend | http://localhost:8000 |
| Backend API Status | http://localhost:8000/api/status |

## 📝 Execution Summary

1. Start the Flask backend on port `8000`.
2. Start the React frontend on port `5173`.
3. Optionally start the live traffic monitor.
4. Optionally start the machine learning detector.
5. Open http://localhost:5173 in your browser.
6. Verify API responses and dashboard updates.

**Important:** Starting the backend and frontend makes the application accessible. Actual attack detection and live dashboard updates additionally depend on successful integration of the traffic-monitoring, ML-detection, and backend components.

---

**Project:** Intrusion Detection System (IDS)  
**Backend:** Python + Flask  
**Frontend:** React + Vite  
**Machine Learning:** Python + Scikit-learn  
**Network Monitoring:** Scapy





























# IDS (Intrusion Detection System) - Full-Stack Project

## 📁 Project Structure

```
IDS/
├── frontend/              # React + Vite dashboard
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   ├── .env.local          (API config for dev)
│   └── .env.production     (API config for prod)
│
├── backend/               # Flask REST API
│   ├── app.py
│   ├── .env               (optional - for backend config)
│   └── venv/
│
└── systems/               # Supporting services & tools
    ├── emulator/          # Containerlab network emulation
    ├── ML/                # ML-based anomaly detection
    ├── Red-Team/          # Red team attack tools
    ├── orchestration/     # Orchestration logic
    ├── live-traffic-montior.py
    ├── alert_dashboard.py
    ├── docs/              # Documentation
    └── venv/              # Python virtualenv for tools
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (frontend)
- Python 3.9+ (backend)
- pip (Python package manager)

### Step 1: Start Backend (Terminal 1)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # or: venv\Scripts\activate (Windows)
pip install flask flask-cors python-dotenv
python3 app.py
```

**Expected output:**
```
============================================================
  IDS BACKEND API SERVER
  Environment: development
  CORS Origins: *
============================================================
  Development URL   : http://localhost:8000
  API Index         : http://localhost:8000/
============================================================
 * Running on http://localhost:8000
```

### Step 2: Start Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

**Expected output:**
```
  ✓ built in 234ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### Step 3: Access the Dashboard

Open your browser: **http://localhost:5173**

---

## 🛠️ Available Commands

### Frontend
```bash
cd frontend

npm install       # Install dependencies
npm run dev       # Start development server
npm run build     # Build for production
npm run preview   # Preview production build
```

### Backend
```bash
cd backend

# First time setup
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run development
python3 app.py

# Run production (with Gunicorn)
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

### Systems & Tools
```bash
cd systems

# Network emulator
cd emulator
# Follow emulator setup in systems/docs/

# Red team tools
cd Red-Team

# ML detector
cd ML

# Orchestration
cd orchestration

# Traffic monitor
python3 live-traffic-montior.py

# Alert dashboard
python3 alert_dashboard.py
```

---

## 📝 Configuration

### Development (.env.local - Frontend)
```
VITE_API_BASE_URL=http://localhost:8000
```

### Production (.env.production - Frontend)
```
VITE_API_BASE_URL=https://api.your-domain.com
```

### Backend (.env - Optional)
```
FLASK_ENV=production
ALLOWED_ORIGINS=https://your-domain.com
```

---

## 📚 Documentation

All documentation is in `systems/docs/`:

- **QUICK_START.md** - Detailed quick start guide
- **BACKEND_CONFIG.md** - Backend configuration guide
- **DEPLOYMENT.md** - Production deployment guide
- **INTEGRATION_SUMMARY.md** - API integration overview
- **API_INTEGRATION.md** - Frontend API details

---

## ✅ Verification

After starting both frontend and backend:

```bash
# Test backend
curl http://localhost:8000/api/status

# Open frontend
# http://localhost:5173

# Check console (F12 → Console tab)
# Should show successful API calls, no errors
```

---

## 🔗 API Endpoints

- `/api/status` - Health check
- `/api/alerts` - Security alerts feed
- `/api/agent/messages` - Agent communication
- `/api/traffic/live` - Live network traffic
- `/api/metrics` - System metrics

For full API documentation, see: `systems/docs/API_INTEGRATION.md`

---

## 🚨 Troubleshooting

### Backend won't start
```bash
# Make sure Python 3.9+ is installed
python3 --version

# Clear venv and reinstall
rm -rf backend/venv
cd backend
python3 -m venv venv
source venv/bin/activate
pip install flask flask-cors python-dotenv
python3 app.py
```

### Frontend won't start
```bash
# Make sure Node.js 18+ is installed
node --version

# Clear node_modules and reinstall
cd techfrontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### API calls failing
- Check backend is running: `curl http://localhost:8000/api/status`
- Check frontend VITE_API_BASE_URL in `.env.local`
- Check browser console (F12) for error messages
- Check backend console for error logs

---

## 📞 Support

For issues or questions:
1. Check documentation in `systems/docs/`
2. Review API logs in browser console (F12)
3. Check backend console output
4. See troubleshooting section above

# IDS
# IDS
# IDS_NEW
# IDS_NEW




# abc
