API: /roles/XXXXX

Payload:
{
  "name": "test abc",
  "permissions": {
    "AI": {
      "AI": {
        "Generate": false,
        "List": false,
        "View": false
      }
    },
    "Assessment": {
      "Assessments": {
        "Create": true,
        "Delete": false,
        "Edit": true,
        "Grade": true,
        "List": true,
        "Take": false,
        "View": true
      },
      "Assignments": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "Grade": true,
        "Submit": false,
        "View": true
      },
      "Practicum": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "View": true
      },
      "Quizzes": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "Take": false,
        "View": true
      }
    },
    "Case": {
      "CaseManagement": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "View": true
      },
      "Coaches": {
        "View": true,
        "Create": false,
        "Edit": false
      },
      "Learners": {
        "View": true,
        "Create": false,
        "Edit": false
      }
    },
    "Coaching": {
      "Coaching": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "View": false
      }
    },
    "Course": {
      "Assessment": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "Grade": true,
        "Take": false,
        "View": true
      },
      "Content": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "View": true
      },
      "Courses": {
        "Create": true,
        "Delete": false,
        "Edit": true,
        "Enroll": false,
        "List": true,
        "Publish": false,
        "View": true
      },
      "Grading": {
        "Edit": true,
        "View": true,
        "Create": false
      },
      "Pricing": {
        "Edit": false,
        "View": false
      },
      "Resources": {
        "Create": true,
        "Delete": true,
        "Edit": true,
        "View": true
      }
    },
    "Dashboard": {
      "Admin": {
        "View": false
      },
      "Coach": {
        "View": false
      },
      "Instructor": {
        "View": true,
        "Create": false,
        "Edit": false
      },
      "Learner": {
        "View": false
      },
      "Superadmin": {
        "View": false
      }
    },
    "Event": {
      "Events": {
        "Create": true,
        "Delete": false,
        "Edit": true,
        "List": true,
        "Register": false,
        "View": true
      }
    },
    "Learner": {
      "Information": {
        "View": false
      },
      "Progress": {
        "Edit": false,
        "View": false
      }
    },
    "Organization": {
      "Organization": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "View": false
      },
      "Settings": {
        "Edit": false,
        "View": false
      }
    },
    "Question": {
      "QuestionLibrary": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "List": false,
        "View": false
      }
    },
    "Report": {
      "Reports": {
        "Create": false,
        "Delete": false,
        "View": false
      }
    },
    "Resource": {
      "Resources": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "List": false,
        "View": false
      }
    },
    "RRI": {
      "RRI": {
        "Assign": false,
        "List": false,
        "Take": false,
        "Update": false,
        "View": false
      }
    },
    "System": {
      "Organizations": {
        "Manage": false
      },
      "Roles": {
        "Manage": false
      },
      "Settings": {
        "Manage": false
      },
      "Superadmin": {
        "Manage": false
      },
      "Users": {
        "Manage": false
      }
    },
    "User": {
      "Account": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "List": false,
        "View": false
      },
      "Profile": {
        "Edit": true,
        "View": true,
        "Create": false
      },
      "Roles": {
        "Create": false,
        "Delete": false,
        "Edit": false,
        "List": false,
        "View": false
      }
    }
  },
  "baseRoleId": "dd97b28f-f61f-4d09-a92d-82db0e8a865d",
  "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7"
}
