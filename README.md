# Fortread - Final Year Project

## 📋 Project Overview


## 👨‍💻 Author
**Nirdesh Subedi**  
 Islington College 
Academic Year: 2025-2026

## 🛠️ Technology Stack

### Backend
- **Java:** 17+
- **Framework:** Spring Boot 3.3.8
- **Build Tool:** Maven
- **Server:** Embedded Tomcat

### Frontend
- **Framework:** React 18
- **Build Tool:** Vite
- **HTTP Client:** Axios
- **Language:** JavaScript (ES6+)

## 📁 Project Structure
```
fortread/
├── backend/          # Spring Boot REST API
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/fortread/backend/
│   │   │   └── resources/
│   │   └── test/
│   └── pom.xml
│
└── frontend/         # React Application
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   └── config/
    └── package.json
```

## 🚀 Getting Started

### Prerequisites
- Java 17 or higher
- Node.js 20.x or higher
- Maven 3.x
- Git

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Run the application:
```bash
./mvnw spring-boot:run
```

3. Backend will start on: `http://localhost:8080`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Frontend will start on: `http://localhost:5173`

## 🔌 API Endpoints

### Base URL
```
http://localhost:8080/api
```

### Available Endpoints
- `GET /api/hello` - Test connection
- `GET /api/status` - System status
- `GET /api/health` - Health check

## ⚙️ Configuration

### Backend Configuration
Edit `backend/src/main/resources/application.properties`

### Frontend Configuration
Create `frontend/.env`:
```
VITE_API_URL=http://localhost:8080
```

## 📝 Development Workflow

### Branch Strategy
- `main` - Production-ready code
- `develop` - Development branch
- `feature/*` - Feature branches
- `bugfix/*` - Bug fix branches

### Commit Message Convention
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes
- `refactor:` - Code refactoring
- `test:` - Test changes
- `chore:` - Build/config changes

## 🧪 Testing

### Backend Tests
```bash
cd backend
./mvnw test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📦 Building for Production

### Backend
```bash
cd backend
./mvnw clean package
```

### Frontend
```bash
cd frontend
npm run build
```

## 📄 License
This project is created for academic purposes as part of Final Year Project.


---

**Last Updated:** 
```

---

