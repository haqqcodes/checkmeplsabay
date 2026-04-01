# Team 10 Large Group Project 

## Team members
The members of the team are:
- Burhaan Ahmed
- Emin Dari
- Zainudin Farah
- Daniel Genanaw
- Ahmed Imtiaz
- Mustafe Hassan Ismaiel
- Yousef Omer-Hashi
- Ibrahim Qamar
- Hanad Abdi Shegow

## Project structure
The project is called `eduPoll`. It consists of:

- `backend/` – Django backend application  
- `frontend/` – React frontend application  
- `backend/polling/` – main Django app containing models, serializers, views, consumers, and tests  

The system supports both live and non-live quizzes, as well as student dashboards and profile pages.  
Live quizzes use WebSockets for real-time communication, with Redis used as the channel layer backend.

## Deployed version of the application
The deployed version of the application can be found [here](https://edupolling.vercel.app).

Example test users:
- (Teacher) username: seed_teacher_1
- (Student) username: seed_student_1
- password: Password123

Note:
- We are using the free tier of render to host our backend. Due to this, in periods of inactivity requests will take longer so when first accessing the app please give the requests a minute.

## Installation instructions
To install the software and use it in your local development environment, you must first set up and activate a local development environment.

The project source code has been developed using Python 3.13, so you are recommended to use the same version.

From the root of the project:

```bash
cd backend
python3.13 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Migrate the database:

```bash
python3 manage.py migrate
```

If you want to use live quizzes locally, make sure Redis is running, as it is required for WebSocket communication.

Run the backend server:

```bash
python3 manage.py runserver
```

### Frontend setup
Open a new terminal:

```bash
cd frontend
npm install
npm start
```

---

## Running tests

### Backend tests
```bash
cd backend
python3 manage.py test
```

### Frontend tests
```bash
cd frontend
npm test -- --watchAll=false
```

---

## Sources
The packages used by this application are specified in `requirements.txt`.

React is used for the frontend and Django REST Framework is used for the backend API.

Redis and Django Channels are used to support WebSocket communication for live quizzes.

Bootstrap/CSS is used for styling components.

Use of generative AI to:
- debug backend and frontend logic issues  
- assist with test case design  
- explain and refine implementation of quiz attempt logic  
- support development of serializers, views, and API structure  
