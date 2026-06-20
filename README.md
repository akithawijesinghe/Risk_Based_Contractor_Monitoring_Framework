# Risk-Based Contractor Monitoring Framework (RCMF)

A web-based contractor monitoring and risk assessment dashboard developed for irrigation construction project monitoring.

---

## Project Overview

The Risk-Based Contractor Monitoring Framework (RCMF) is designed to support monitoring officers and project managers in evaluating contractor performance, identifying risks, and generating early warning alerts for irrigation construction projects.

The system provides a centralized dashboard for contractor management, risk assessments, reporting, and project monitoring.

---

## Key Features

### Dashboard

- Project monitoring dashboard
- KPI summary cards
- Risk classification charts
- Project progress tracking
- Recent alerts and activities

### Contractor Management

- Add contractors
- Edit contractor details
- Manage contractor records
- Track project assignments
- Contractor performance monitoring

### Risk Assessment

Five-factor risk evaluation model:

1. Financial Capability
2. Technical Capability
3. Resource Availability
4. Project Progress
5. Management Capability

Automatic risk score calculation:

- Low Risk
- Medium Risk
- High Risk

### Early Warning Alerts

- High-risk contractor detection
- Alert severity levels
- Alert status tracking
- Search and filter functionality

### Reports

- Contractor summary reports
- Risk analysis reports
- PDF export functionality

---

## Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript (Vanilla JS)

### UI Framework

- Tailwind CSS

### Data Visualization

- Chart.js

### Data Storage

- JSON-based sample datasets

---

## Project Structure

```text
rcmf-dashboard
│
├── index.html
├── dashboard.html
├── contractors.html
├── assessment.html
├── alerts.html
├── reports.html
│
├── assets
│   ├── css
│   │   └── styles.css
│   │
│   ├── js
│   │   ├── app.js
│   │   ├── dashboard.js
│   │   ├── contractors.js
│   │   ├── assessment.js
│   │   ├── alerts.js
│   │   └── reports.js
│   │
│   └── data
│       ├── contractors.json
│       ├── assessments.json
│       ├── alerts.json
│       ├── projects.json
│       └── metrics.json
│
└── README.md
```

---

## User Roles

- Monitoring Officers
- Project Engineers
- Project Managers
- Government Monitoring Authorities

---

## Risk Classification

| Score | Risk Level |
|---------|------------|
| 5 - 7 | Low Risk |
| 8 - 11 | Medium Risk |
| 12 - 15 | High Risk |

---

## How to Run

Clone repository:

```bash
git clone <repository-url>
```

Move into project:

```bash
cd rcmf-dashboard
```

Open:

```bash
index.html
```

or use VS Code Live Server.

---

## Future Enhancements

- Database integration
- Authentication system
- Role-based access control
- Real-time notifications
- Cloud deployment
- Analytics dashboard
- API integration

---

## Author

Akitha Wijesinghe
