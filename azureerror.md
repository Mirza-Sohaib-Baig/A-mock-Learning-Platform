API: api/courses/XXX/files

request:
{"path":"module-1/lesson-1/645645645.json","content":"uploads/1768485048564-test.mp4","contentType":"video/mp4","fileTitle":"645645645","fileType":"video","makePublic":false}

ResponseL:
{
    "code": 500,
    "status": "error",
    "message": "File upload failed: Failed to upload video: Failed to upload video: 401 {\"error\":{\"type\":\"unauthorized\",\"messages\":[\"Unauthorized request\"]}} (Status: 401)",
    "data": null,
    "errorDetails": {
        "message": "Failed to upload video: Failed to upload video: 401 {\"error\":{\"type\":\"unauthorized\",\"messages\":[\"Unauthorized request\"]}} (Status: 401)",
        "name": "Error",
        "stack": "Error: Failed to upload video: Failed to upload video: 401 {\"error\":{\"type\":\"unauthorized\",\"messages\":[\"Unauthorized request\"]}} (Status: 401)\n    at CoursesService.uploadFile (/home/site/wwwroot/dist/src/modules/courses/services/courses.service.js:611:42)\n    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)\n    at async CoursesController.uploadFile (/home/site/wwwroot/dist/src/modules/courses/controllers/courses.controller.js:76:20)",
        "statusCode": 500,
        "constructorName": "Error",
        "originalError": {
            "message": "Failed to upload video: 401 {\"error\":{\"type\":\"unauthorized\",\"messages\":[\"Unauthorized request\"]}} (Status: 401)",
            "name": "Error"
        }
    },
    "debugInfo": {
        "courseId": "48ea1778-0764-46d6-9011-7d7977783fbc",
        "uploadFileDto": {
            "path": "module-1/lesson-1/645645645.json",
            "contentType": "video/mp4",
            "fileType": "video",
            "fileTitle": "645645645",
            "makePublic": false,
            "contentLength": 30
        },
        "timestamp": "2026-01-15T13:54:31.554Z"
    }
}
