# Raffle System

This project is a raffle and prize-drawing application for events such as alumni gatherings. It provides a simple interface for managing participants, prizes, and the live drawing flow.

## What it does

The app lets you:
- manage participants and prizes
- run a live raffle experience with a display view
- reveal winners and show the results
- switch between admin, prize selection, spin, and winner views

The project has a React frontend and an Express + Prisma backend.

## Requirements

Install the following:
- Node.js
- npm

## Install dependencies

From the project root:

```bash
npm install
```

From the server folder:

```bash
cd server
npm install
```

## Database setup

The backend uses Prisma with SQLite. Initialize the database before starting the server:

```bash
cd server
npx prisma generate
npx prisma db push
```

## Run the project

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
npm run dev
```

The frontend will usually run at http://localhost:5173 and the backend at http://localhost:3002.
