# AI-Based Network Intrusion Detection System (AI-NIDS)

Production-grade, full-stack cybersecurity web platform for real-time Network Intrusion Detection using Machine Learning trained on the **NSL-KDD benchmark dataset**.
--
## 1. System Architecture
```mermaid
graph TD
    Client["React + TypeScript + Tailwind CSS Frontend"] <-->|REST API / WebSockets| Server["FastAPI Backend"]
    Server <-->|SQLAlchemy ORM| DB[("SQLite / PostgreSQL Database")]
    Server <-->|Inference Engine| ML["Scikit-learn Joblib Models"]
    Server <-->|Traffic Adapter| Sim["Demo Traffic Generator / PCAP Adapter Stub"]
    
    subgraph ML_Pipeline ["ML Pipeline"]
        Raw["NSL-KDD Dataset"] --> Pre["Cleaning & Encoding"]
        Pre --> FS["20-Feature Selector"]
        FS --> Train["Train DT & RF Classifiers"]
        Train --> Export["Joblib Artifacts .pkl"]
    end
```
---
## 2. Key Features

- **NSL-KDD Supervised ML Classification**: Compares **Random Forest** and **Decision Tree** models trained on 20 discriminative traffic features.
- **Real-Time Live Traffic Stream**: Continuous WebSocket stream broadcasting simulated network traffic flows and live intrusion verdicts to the SOC dashboard.
- **Interactive Detection Test Bench**: Form interface allowing security analysts to enter custom network vectors or apply attack presets (DoS SYN Flood, Port Sweep Probe, Normal HTTP).
- **SOC Alert Management**: Automatic alert generation upon attack detection with configurable severity scoring (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) and lifecycle status transitions (`OPEN`, `ACKNOWLEDGED`, `RESOLVED`).
- **Role-Based Access Control (RBAC)**: JWT authentication enforcing granular permissions for `ADMIN`, `ANALYST`, and `VIEWER` roles.
- **Audit Logging**: Persisted database event tracking for login attempts, manual predictions, alert acknowledgments, and API usage.
- **ML Performance Analytics**: Visual confusion matrices, accuracy comparisons, and top 20 feature importances bar charts.

---

## 3. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React icons, Axios.
- **Backend**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy ORM.
- **Machine Learning**: Scikit-Learn, Pandas, NumPy, Joblib.
- **Database**: SQLite (local development) / PostgreSQL (production docker).
- **Containerization**: Docker & Docker Compose.

---

## 4. ML Pipeline & Model Metrics

Model performance evaluated on the official **NSL-KDD Test Set (22,544 samples)** using the 20 top selected features:

| Model Classifier | Accuracy | Precision | Recall | F1-Score | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Random Forest** | **78.00%** | **96.68%** | **63.53%** | **76.68%** | **SELECTED BEST** |
| **Decision Tree** | 75.96% | 96.13% | 60.19% | 74.03% | Evaluated |

### Top 20 Selected Features
`['src_bytes', 'dst_bytes', 'flag', 'logged_in', 'same_srv_rate', 'dst_host_srv_count', 'diff_srv_rate', 'dst_host_same_srv_rate', 'serror_rate', 'srv_serror_rate', 'service', 'count', 'dst_host_same_src_port_rate', 'protocol_type', 'dst_host_srv_diff_host_rate', 'dst_host_srv_serror_rate', 'dst_host_diff_srv_rate', 'srv_count', 'dst_host_count', 'dst_host_rerror_rate']`

---

## 5. Getting Started & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm

### 1. Install Backend Dependencies & Train Model

```bash
# Install Python packages
pip install -r requirements.txt

# Run ML pipeline to download NSL-KDD dataset and train models
python backend/ml/train.py
```
### 2. Start FastAPI Backend Server

```bash
# From workspace root
uvicorn backend.app.main:app --reload --port 8000
```
Backend API interactive documentation available at `http://localhost:8000/docs`.

### 3. Start React Frontend Server

```bash
# Navigate to frontend folder
cd frontend

# Install Node dependencies
npm install

# Run Vite dev server
npm run dev
```
Open `http://localhost:5173` in your browser.
---

## 6. Default Demo Credentials

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@nids.sec` | `Admin@123456` | Full system access, resolve alerts |
| **ANALYST** | `analyst@nids.sec` | `Analyst@123456` | View traffic, acknowledge/resolve alerts |

---

## 7. Running Backend Tests

```bash
# Execute Pytest suite
pytest
```

---

## 8. Docker Deployment

```bash
# Build and run containers for backend, frontend, and PostgreSQL
docker-compose up --build
```

---

## 3D Network Threat Visualization

### Overview
The **3D Network Threat Visualization** provides security analysts with an immersive, spatial view of network topology and active traffic flows in real time. By projecting live 5-tuple network conversations into a 3D coordinate space, the visualization enables SOC teams to rapidly identify intrusion vectors, track lateral movement patterns, and evaluate network threat densities without parsing complex tabular logs.

### Technology Stack & Implementation Status
- **Current Rendering Engine**: Built upon the existing React 18, Vite, and TypeScript frontend architecture, integrating with the SOC dashboard.
- **Three.js / React Three Fiber**: Designed to leverage WebGL rendering via Three.js (`three`) and React Three Fiber (`@react-three/fiber`, `@react-three/drei`). *(Note: Three.js dependencies are not bundled in the base `frontend/package.json` to maintain a lightweight core package; WebGL canvas support can be enabled as an extended visualizer module).*
- **State Management & Updates**: Consumes live WebSocket traffic events from `TrafficWebSocketClient` (`frontend/src/services/websocket.ts`).

### Topology & Connection Representation
- **Monitored Server / Central Node**: Positioned at the origin `(0, 0, 0)` of the 3D space, representing the local defended host network or gateway interface.
- **External Network Nodes**: Remote source and destination IP addresses positioned dynamically in spherical/orbital clusters around the central host. Node radii and pulse frequencies indicate traffic volume and activity level.
- **Flow Edges (Connections)**: Dynamic 3D line connectors spanning source and destination nodes, illustrating active communication channels with directional flow indicators.

### Color Legend
The visualization adheres to a standardized SOC threat hierarchy:
- **Green** (`#10b981`): **Normal traffic** — Legitimate network flows, verified benign broadcasts, and benign HTTP/HTTPS/DNS packets.
- **Orange** (`#f59e0b`): **Suspicious traffic** — Flows flagged as `UNVERIFIED` by the alert validation engine, low-to-medium confidence anomalies, or unusual probe patterns.
- **Red** (`#ef4444`): **Detected attacks** — Confirmed malicious intrusions (e.g., DoS SYN floods, Port Sweeps, R2L, U2R) classified by the ML inference engine with elevated alert severity.
- **Blue** (`#38bdf8`): **Monitored network/server** — Defended internal host infrastructure, local network interfaces, and core gateway nodes.

### Interactive Controls
- **Rotation**: Left-click (or single-finger drag) to orbit 360 degrees around the 3D topology and inspect traffic density from any perspective.
- **Zoom**: Mouse scroll wheel (or two-finger pinch) to zoom into specific IP clusters or zoom out for a high-level macro view of all concurrent connections.
- **Pan**: Right-click + drag (or two-finger drag) to translate the camera along the view plane and navigate across disparate subnets.
- **Clicking Nodes**: Selecting any node halts its animation, highlights its connected flow vectors, and displays an inspector overlay with detailed telemetry.

### Attack Information Display
When an active threat or node is selected, the inspector panel displays the following real-time metadata (matching the implemented `TrafficEvent` schema):
- **Source IP**: Originating host IP address (`source_ip`).
- **Destination IP**: Target host or server IP address (`destination_ip`).
- **Protocol**: Transport protocol (`TCP`, `UDP`, or `ICMP`).
- **Port**: Source and destination port numbers (`source_port` / `destination_port`, e.g., `443`, `80`, `53`).
- **Attack Type**: Classification verdict from the NSL-KDD model (`Normal`, `DoS`, `Probe`, `R2L`, `U2R`).
- **Confidence**: Model prediction certainty score expressed as a percentage (`confidence`, e.g., `96.8%`).
- **Timestamp**: Event recording time (`timestamp`, formatted as `HH:MM:SS`).

### Real-Time Backend & ML Integration
The 3D visualization is coupled directly to the existing production AI-NIDS pipeline:
1. **Passive Sniffing**: Live network frames are captured from the active Wi-Fi/Ethernet interface via Scapy and Npcap (`PacketCaptureAdapter`).
2. **Flow Aggregation**: Raw packets are assembled into bidirectional 5-tuple flows (`FlowAggregator`), extracting the exact 20 NSL-KDD features.
3. **ML Classification**: The pre-trained `RandomForestClassifier` (`best_model.pkl`) evaluates the flow and assigns a verdict (`NORMAL` vs `ATTACK`).
4. **WebSocket Distribution**: The backend broadcasts persisted flow records via `/api/traffic/ws`, which the frontend consumes to immediately update 3D node positions, connection colors, and threat metrics without page refreshes.

### Screenshot Placeholder

![3D Network Threat Visualization Dashboard](docs/screenshots/3d_network_threat_visualization.png)
*Figure: 3D Network Threat Visualization Dashboard (Place actual dashboard screenshot at `docs/screenshots/3d_network_threat_visualization.png`)*

### Installation & Usage Instructions

1. **Start the FastAPI Backend Server**:
   ```bash
   # From workspace root
   uvicorn backend.app.main:app --reload --port 8000
   ```
   *Verify API status at `http://localhost:8000/docs`.*

2. **Start the Frontend Development Server**:
   ```bash
   # Navigate to frontend folder
   cd frontend

   # Install dependencies
   npm install

   # Launch Vite server
   npm run dev
   ```

3. **Accessing and Using the 3D Visualization**:
   - Open your browser to `http://localhost:5173`.
   - Log in using an analyst or admin account (e.g., `admin@nids.sec` / `Admin@123456`).
   - Navigate to the 3D visualization view from the sidebar navigation.
   - Use mouse or touch controls to orbit, zoom, and pan around the network topology.
   - Click on any node or connection line to inspect the real-time attack telemetry, ML confidence, and 5-tuple details.

---

## 9. Important Technical Limitations

1. **NSL-KDD Dataset Scope**: NSL-KDD is a research benchmark dataset. While effective for learning baseline features, modern production networks require continuous model retraining on contemporary traffic captures.
2. **Real-Time Passive Packet Capture & Interface Visibility**: `PacketCaptureAdapter` uses Python **Scapy** and **Npcap** on Windows to passively sniff live IPv4/IPv6 packets on Wi-Fi and Ethernet interfaces, aggregate bidirectional 5-tuple flows, and extract the 20 NSL-KDD features. Note that passive capture on a local Wi-Fi/Ethernet NIC observes traffic sent to/from the host and broadcast/multicast frames; unicast traffic between other separate devices on a switched network requires switch port mirroring (SPAN) or an inline tap.
3. **Supervised vs Zero-Day Detection**: Supervised classifiers detect known attack signatures present in the dataset. Detection of novel zero-day exploits requires future unsupervised anomaly detection integration.

---

## 10. Future Roadmap

- **Phase 1**: NSL-KDD + Decision Tree / Random Forest (Completed)
- **Phase 2**: Real-time packet capture adapter integration via Scapy & Npcap (Completed)
- **Phase 3**: WebSocket live SOC event monitoring (Completed)
- **Phase 4**: Unsupervised Autoencoder anomaly detection for zero-day threat isolation
- **Phase 5**: Deep Learning LSTM sequence models for temporal flow analysis
- **Phase 6**: Syslog / CEF forwarding for Splunk & Elastic SIEM integration
- **Phase 7**: Automated firewall IP blocking via authorized API hooks
- **Phase 8**: Continuous model retraining pipeline
- **Phase 9**: Threat intelligence feed integration (MISP / AlienVault OTX
