# ezGroups Backend

This is the backend for ezGroups, a tool to simplify the creation of WhatsApp groups.

## Features

- Create WhatsApp groups via a REST API.
- Add members to the group from a CSV file or a list of members.
- Promote a member to be an admin of the group.
- The bot automatically leaves the group after promoting the admin.

## Libraries Used

This project relies on the following libraries:

- **[whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js)**: A WhatsApp client library for NodeJS that connects through the WhatsApp Web browser app.
- **[express](https://expressjs.com)**: A fast, unopinionated, minimalist web framework for Node.js.
- **[qrcode-terminal](https://github.com/gtanner/qrcode-terminal)**: A library to generate QR codes in the terminal.
- **[multer](https://github.com/expressjs/multer)**: A node.js middleware for handling `multipart/form-data`, which is primarily used for uploading files.
- **[csv-parser](https://github.com/mafintosh/csv-parser)**: A streaming CSV parser for node.js that is fast and easy to use.
- **[cors](https://github.com/expressjs/cors)**: A node.js package for providing a Connect/Express middleware that can be used to enable CORS with various options.

## API Endpoints

### `POST /groups`

This endpoint creates a new WhatsApp group.

**Request Body:**

The request body can be either `application/json` or `multipart/form-data`.

**`application/json`:**

```json
{
  "groupName": "My Awesome Group",
  "admin": {
    "name": "Admin Name",
    "phone": "919876543210"
  },
  "members": [
    {
      "name": "Member 1",
      "phone": "911234567890"
    },
    {
      "name": "Member 2",
      "phone": "910987654321"
    }
  ]
}
```

**`multipart/form-data`:**

When using `multipart/form-data`, you can upload a CSV file with the members' information.

- `groupName`: The name of the group.
- `adminName`: The name of the admin.
- `adminPhone`: The phone number of the admin.
- `csvFile`: The CSV file containing the members' information. The CSV file must have two columns: `name` and `phone`.

**Example CSV file:**

```csv
name,phone
Member 1,911234567890
Member 2,910987654321
```

**Success Response:**

```json
{
  "message": "Group created successfully!",
  "groupId": "120363048743388387@g.us",
  "inviteLink": "https://chat.whatsapp.com/xxxxxxxxxxxxxxxxxxxxxx",
  "inviteRequiredFor": []
}
```

**Error Response:**

```json
{
  "error": "Error message"
}
```

## How to Run

1. **Clone the repository:**

   ```bash
   git clone https://github.com/your-username/ez-groups_back.git
   ```

2. **Install the dependencies:**

   ```bash
   npm install
   ```

3. **Start the server:**

   ```bash
   node index.js
   ```

4. **Scan the QR code:**

   When you start the server, a QR code will be displayed in the terminal. Scan this QR code with your WhatsApp mobile app to log in.

5. **Send requests to the API.**

## Docker

You can also run this project using Docker.

1. **Build the Docker image:**

   ```bash
   docker build -t ezgroups-backend .
   ```

2. **Run the Docker container:**

   ```bash
   docker run -p 3000:3000 ezgroups-backend
   ```

## Folder Structure

```
.
├── .dockerignore
├── .gitignore
├── dockerfile
├── index.js
├── package-lock.json
├── package.json
├── README.md
├── session/
└── uploads/
```

- **`session/`**: This directory stores the session data for the WhatsApp client. This allows the client to stay logged in even after the server is restarted.
- **`uploads/`**: This directory is used to temporarily store the CSV files that are uploaded to the server. The files are deleted after they are processed.
