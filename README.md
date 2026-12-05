# Task App

A CRUD app: a browser frontend talks to an Express API, which stores data in SQLite.

## Run it

    npm install
    npm start

Open http://localhost:3000. Add some tasks, stop the server (Ctrl+C), start it again, and the tasks are still there. They are stored in `data.db`.

## Schema

Table `tasks`: `id` (primary key), `title` (1 to 200 characters, not null), `done` (0 or 1), `created_at` (timestamp).

## API

| Method | Path              | Body              | Purpose            |
|--------|-------------------|-------------------|--------------------|
| GET    | /api/tasks        |                   | List tasks         |
| POST   | /api/tasks        | `{ "title": "…" }`| Create a task      |
| PATCH  | /api/tasks/:id    | `{ "title"?, "done"? }` | Update a task |
| DELETE | /api/tasks/:id    |                   | Delete a task      |

## Validation

Input is checked in the API before any write: titles must be strings of 1 to 200 characters after trimming, `done` must be a boolean, and ids must be integers. The database also has CHECK constraints as a backup.

## Decisions

- **SQLite via better-sqlite3:** a real SQL database with no separate server to install, so the project is easy to run.
- **Validation in the API, not just the browser:** the browser check is a convenience, while the API check protects the data from any client.
- **Reload after every write:** the UI always shows what is in the database, not what it assumed.
- **Title is the only editable field:** kept small on purpose. The API already supports editing it if you want to add an edit form.