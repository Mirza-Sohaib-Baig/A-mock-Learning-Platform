role permisson save API:
POST: /api/roles

Payload:
{"name":"test","permissionIds":["2687fe4c-3b41-49b7-824b-6ea1066e3b92","d78f4f75-5154-4fb7-a8f9-9475de5f6e5f","3a975fdb-5406-4cce-8a31-e7dc15ddd1cf","1b088810-8dec-434a-b143-582cc56233f2","6289be7c-2cce-44a0-8640-197ace8194c7","4b9dab43-d1da-4e03-9698-f3c6b1a578af","8e48fe41-503d-4aa2-b1c7-8b1fb6b91967","9b7d3578-e959-4be6-af3b-21d2f20243af","9cddd7a2-9b60-48b7-bee7-65f75622a103","309da3f2-2dd3-41bc-823d-5fc950275bc8","c3ec7653-955d-454d-8fca-8ffc72e582ff","9aac8a27-049e-4edf-94a0-b16f5db41f3f","e4c9239e-067e-4795-8178-756547cbdc4a","ff093b6f-c77c-4322-8759-030efd759858","1a47fb74-6a1c-4b0e-a16c-02ffdc98b15f","c7af27c1-98fe-4f1d-9c47-aee90f5a0da7","f0a37c63-fb41-44af-b0e6-9fd82fa517fd","d7842baa-156e-4366-883a-eb9b8ead14b0","c444b45b-08f3-42ed-8825-0c71fa862e65","8268c409-4f19-4c57-97e2-4ec9ff11bbf5","5bf7fc94-53fb-43e2-874a-1490b683785c","40a2aa06-75d1-4475-9a20-11d7467b9b55","338c01a9-9281-4fb6-912f-1f114b32521c","7e205abc-29c4-4f80-9608-7334c5b68310","51549d66-b8e4-4a78-a977-e247eed5f057","6fef7f56-2ac2-4de5-a112-da2982853aaa","7d07c8a5-78fc-49e5-82da-ddbc33721f6a","4a63b7a7-df73-4265-afa8-b60a3e1acfc7","099218ba-1bb3-4a16-a4fc-b8d7f906b561","993ced59-b712-47ef-a371-9b5a0bcb097a","e25024ef-de00-4c28-8781-d890ad8912e5","8407c6fc-8076-4e09-ae5b-cde40ee92add","b1eaf668-9778-4058-ab20-f5e51ad3a956","8ef96a26-1191-4ee9-bed9-42f0244a0470","8d4f9690-fd28-487e-abca-ad4d468b0405","bda08c1d-a8e9-4a4d-9de8-12e14271e952","ffba5fc4-6c41-4581-9764-c0a917c8df4c","4d3f99f7-ee1b-4a6b-b612-15d53e7ae2f4","04ebe841-f786-4ad4-9418-adb556a9a6ec","8bfe2489-f201-4c39-9257-84168bfb2899","3a43a650-d2ca-4fbf-83b9-49f8b683bc0f","311d1691-259f-43ae-a343-865302f6551d","b3ef7103-2094-4aed-8051-98783cf4242c","f2043e6a-bad9-4bf7-a832-44e42b2595d6","d8d3829d-0e74-4f0a-8cf0-d7c1da1f7d10","5cd84815-3fce-47b5-bbe7-d529374c5270","122acd72-510c-487e-b93b-66239d7268ce","2b7fc6b1-dfbf-4f27-aec6-61c640df5423","ee5e811e-c6dc-4104-a992-0f7773d23e62","5893a25c-1659-4124-84a1-8076d5edf8a5"],"baseRoleId":"a4de2321-2740-46c9-a73b-5dd13ec4b933","organizationId":"103d6e39-290e-4e8a-b051-ebbe08687c48"}

Response:
{
    "code": 201,
    "status": "success",
    "message": "Success",
    "data": {
        "id": "88ef8349-1399-4f87-b4f7-26db8b517fec",
        "name": "test",
        "description": null,
        "status": true,
        "permissions": {
            "Assessment": {
                "Assignments": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true,
                    "Grade": true
                },
                "Assessments": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Grade": true,
                    "List": true
                },
                "Practicum": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Quizzes": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                }
            },
            "Case": {
                "Coaches": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                },
                "CaseManagement": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Learners": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                }
            },
            "Course": {
                "Assessment": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true,
                    "Grade": true
                },
                "Content": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Courses": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "List": true
                },
                "Grading": {
                    "Create": false,
                    "View": true,
                    "Edit": true
                },
                "Resources": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                }
            },
            "Dashboard": {
                "Instructor": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                }
            },
            "Event": {
                "Events": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "List": true
                }
            },
            "User": {
                "Profile": {
                    "Create": false,
                    "View": true,
                    "Edit": true
                }
            }
        },
        "createdAt": "2026-01-06T03:12:33.312Z",
        "updatedAt": "2026-01-06T03:12:33.312Z",
        "baseRoleId": "a4de2321-2740-46c9-a73b-5dd13ec4b933",
        "organizationId": "103d6e39-290e-4e8a-b051-ebbe08687c48",
        "organizationName": "Demo Testing Internal",
        "isSystemRole": false,
        "permissionCount": 50,
        "_timezone": "UTC"
    }
}

----------------------------------------------------------------------------------------------------------------

Edit Permisson detai API:
/roles/XXXXX/permissions 

Response:
{
    "code": 200,
    "status": "success",
    "message": "Success",
    "data": {
        "roleId": "88ef8349-1399-4f87-b4f7-26db8b517fec",
        "roleName": "test",
        "permissions": [
            {
                "id": "4b9dab43-d1da-4e03-9698-f3c6b1a578af",
                "name": "assessment.assignment.create",
                "module": "Assessment",
                "function": "Assignments",
                "action": "Create"
            },
            {
                "id": "8e48fe41-503d-4aa2-b1c7-8b1fb6b91967",
                "name": "assessment.assignment.delete",
                "module": "Assessment",
                "function": "Assignments",
                "action": "Delete"
            },
            {
                "id": "9b7d3578-e959-4be6-af3b-21d2f20243af",
                "name": "assessment.assignment.edit",
                "module": "Assessment",
                "function": "Assignments",
                "action": "Edit"
            },
            {
                "id": "9cddd7a2-9b60-48b7-bee7-65f75622a103",
                "name": "assessment.assignment.grade",
                "module": "Assessment",
                "function": "Assignments",
                "action": "Grade"
            },
            {
                "id": "309da3f2-2dd3-41bc-823d-5fc950275bc8",
                "name": "assessment.assignment.view",
                "module": "Assessment",
                "function": "Assignments",
                "action": "View"
            },
            {
                "id": "2687fe4c-3b41-49b7-824b-6ea1066e3b92",
                "name": "assessment.create",
                "module": "Assessment",
                "function": "Assessments",
                "action": "Create"
            },
            {
                "id": "d78f4f75-5154-4fb7-a8f9-9475de5f6e5f",
                "name": "assessment.edit",
                "module": "Assessment",
                "function": "Assessments",
                "action": "Edit"
            },
            {
                "id": "3a975fdb-5406-4cce-8a31-e7dc15ddd1cf",
                "name": "assessment.grade",
                "module": "Assessment",
                "function": "Assessments",
                "action": "Grade"
            },
            {
                "id": "1b088810-8dec-434a-b143-582cc56233f2",
                "name": "assessment.list",
                "module": "Assessment",
                "function": "Assessments",
                "action": "List"
            },
            {
                "id": "c3ec7653-955d-454d-8fca-8ffc72e582ff",
                "name": "assessment.practicum.create",
                "module": "Assessment",
                "function": "Practicum",
                "action": "Create"
            },
            {
                "id": "9aac8a27-049e-4edf-94a0-b16f5db41f3f",
                "name": "assessment.practicum.delete",
                "module": "Assessment",
                "function": "Practicum",
                "action": "Delete"
            },
            {
                "id": "e4c9239e-067e-4795-8178-756547cbdc4a",
                "name": "assessment.practicum.edit",
                "module": "Assessment",
                "function": "Practicum",
                "action": "Edit"
            },
            {
                "id": "ff093b6f-c77c-4322-8759-030efd759858",
                "name": "assessment.practicum.view",
                "module": "Assessment",
                "function": "Practicum",
                "action": "View"
            },
            {
                "id": "1a47fb74-6a1c-4b0e-a16c-02ffdc98b15f",
                "name": "assessment.quiz.create",
                "module": "Assessment",
                "function": "Quizzes",
                "action": "Create"
            },
            {
                "id": "c7af27c1-98fe-4f1d-9c47-aee90f5a0da7",
                "name": "assessment.quiz.delete",
                "module": "Assessment",
                "function": "Quizzes",
                "action": "Delete"
            },
            {
                "id": "f0a37c63-fb41-44af-b0e6-9fd82fa517fd",
                "name": "assessment.quiz.edit",
                "module": "Assessment",
                "function": "Quizzes",
                "action": "Edit"
            },
            {
                "id": "d7842baa-156e-4366-883a-eb9b8ead14b0",
                "name": "assessment.quiz.view",
                "module": "Assessment",
                "function": "Quizzes",
                "action": "View"
            },
            {
                "id": "6289be7c-2cce-44a0-8640-197ace8194c7",
                "name": "assessment.view",
                "module": "Assessment",
                "function": "Assessments",
                "action": "View"
            },
            {
                "id": "338c01a9-9281-4fb6-912f-1f114b32521c",
                "name": "case.coaches.view",
                "module": "Case",
                "function": "Coaches",
                "action": "View"
            },
            {
                "id": "c444b45b-08f3-42ed-8825-0c71fa862e65",
                "name": "case.create",
                "module": "Case",
                "function": "CaseManagement",
                "action": "Create"
            },
            {
                "id": "8268c409-4f19-4c57-97e2-4ec9ff11bbf5",
                "name": "case.delete",
                "module": "Case",
                "function": "CaseManagement",
                "action": "Delete"
            },
            {
                "id": "5bf7fc94-53fb-43e2-874a-1490b683785c",
                "name": "case.edit",
                "module": "Case",
                "function": "CaseManagement",
                "action": "Edit"
            },
            {
                "id": "7e205abc-29c4-4f80-9608-7334c5b68310",
                "name": "case.learners.view",
                "module": "Case",
                "function": "Learners",
                "action": "View"
            },
            {
                "id": "40a2aa06-75d1-4475-9a20-11d7467b9b55",
                "name": "case.view",
                "module": "Case",
                "function": "CaseManagement",
                "action": "View"
            },
            {
                "id": "51549d66-b8e4-4a78-a977-e247eed5f057",
                "name": "course.assessment.create",
                "module": "Course",
                "function": "Assessment",
                "action": "Create"
            },
            {
                "id": "6fef7f56-2ac2-4de5-a112-da2982853aaa",
                "name": "course.assessment.delete",
                "module": "Course",
                "function": "Assessment",
                "action": "Delete"
            },
            {
                "id": "7d07c8a5-78fc-49e5-82da-ddbc33721f6a",
                "name": "course.assessment.edit",
                "module": "Course",
                "function": "Assessment",
                "action": "Edit"
            },
            {
                "id": "4a63b7a7-df73-4265-afa8-b60a3e1acfc7",
                "name": "course.assessment.grade",
                "module": "Course",
                "function": "Assessment",
                "action": "Grade"
            },
            {
                "id": "099218ba-1bb3-4a16-a4fc-b8d7f906b561",
                "name": "course.assessment.view",
                "module": "Course",
                "function": "Assessment",
                "action": "View"
            },
            {
                "id": "993ced59-b712-47ef-a371-9b5a0bcb097a",
                "name": "course.content.create",
                "module": "Course",
                "function": "Content",
                "action": "Create"
            },
            {
                "id": "e25024ef-de00-4c28-8781-d890ad8912e5",
                "name": "course.content.delete",
                "module": "Course",
                "function": "Content",
                "action": "Delete"
            },
            {
                "id": "8407c6fc-8076-4e09-ae5b-cde40ee92add",
                "name": "course.content.edit",
                "module": "Course",
                "function": "Content",
                "action": "Edit"
            },
            {
                "id": "b1eaf668-9778-4058-ab20-f5e51ad3a956",
                "name": "course.content.view",
                "module": "Course",
                "function": "Content",
                "action": "View"
            },
            {
                "id": "8ef96a26-1191-4ee9-bed9-42f0244a0470",
                "name": "course.create",
                "module": "Course",
                "function": "Courses",
                "action": "Create"
            },
            {
                "id": "8d4f9690-fd28-487e-abca-ad4d468b0405",
                "name": "course.edit",
                "module": "Course",
                "function": "Courses",
                "action": "Edit"
            },
            {
                "id": "4d3f99f7-ee1b-4a6b-b612-15d53e7ae2f4",
                "name": "course.grading.edit",
                "module": "Course",
                "function": "Grading",
                "action": "Edit"
            },
            {
                "id": "04ebe841-f786-4ad4-9418-adb556a9a6ec",
                "name": "course.grading.view",
                "module": "Course",
                "function": "Grading",
                "action": "View"
            },
            {
                "id": "bda08c1d-a8e9-4a4d-9de8-12e14271e952",
                "name": "course.list",
                "module": "Course",
                "function": "Courses",
                "action": "List"
            },
            {
                "id": "8bfe2489-f201-4c39-9257-84168bfb2899",
                "name": "course.resource.create",
                "module": "Course",
                "function": "Resources",
                "action": "Create"
            },
            {
                "id": "3a43a650-d2ca-4fbf-83b9-49f8b683bc0f",
                "name": "course.resource.delete",
                "module": "Course",
                "function": "Resources",
                "action": "Delete"
            },
            {
                "id": "311d1691-259f-43ae-a343-865302f6551d",
                "name": "course.resource.edit",
                "module": "Course",
                "function": "Resources",
                "action": "Edit"
            },
            {
                "id": "b3ef7103-2094-4aed-8051-98783cf4242c",
                "name": "course.resource.view",
                "module": "Course",
                "function": "Resources",
                "action": "View"
            },
            {
                "id": "ffba5fc4-6c41-4581-9764-c0a917c8df4c",
                "name": "course.view",
                "module": "Course",
                "function": "Courses",
                "action": "View"
            },
            {
                "id": "f2043e6a-bad9-4bf7-a832-44e42b2595d6",
                "name": "dashboard.instructor.view",
                "module": "Dashboard",
                "function": "Instructor",
                "action": "View"
            },
            {
                "id": "d8d3829d-0e74-4f0a-8cf0-d7c1da1f7d10",
                "name": "event.create",
                "module": "Event",
                "function": "Events",
                "action": "Create"
            },
            {
                "id": "5cd84815-3fce-47b5-bbe7-d529374c5270",
                "name": "event.edit",
                "module": "Event",
                "function": "Events",
                "action": "Edit"
            },
            {
                "id": "122acd72-510c-487e-b93b-66239d7268ce",
                "name": "event.list",
                "module": "Event",
                "function": "Events",
                "action": "List"
            },
            {
                "id": "2b7fc6b1-dfbf-4f27-aec6-61c640df5423",
                "name": "event.view",
                "module": "Event",
                "function": "Events",
                "action": "View"
            },
            {
                "id": "ee5e811e-c6dc-4104-a992-0f7773d23e62",
                "name": "user.profile.edit",
                "module": "User",
                "function": "Profile",
                "action": "Edit"
            },
            {
                "id": "5893a25c-1659-4124-84a1-8076d5edf8a5",
                "name": "user.profile.edit.others",
                "module": "User",
                "function": "Profile",
                "action": "View"
            }
        ],
        "_timezone": "UTC"
    }
}

role page detail
API: /roles/XXXX

Response:
{
    "code": 200,
    "status": "success",
    "message": "Success",
    "data": {
        "id": "88ef8349-1399-4f87-b4f7-26db8b517fec",
        "name": "test",
        "description": null,
        "status": true,
        "permissions": {
            "Assessment": {
                "Assignments": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true,
                    "Grade": true
                },
                "Assessments": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Grade": true,
                    "List": true
                },
                "Practicum": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Quizzes": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                }
            },
            "Case": {
                "Coaches": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                },
                "CaseManagement": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Learners": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                }
            },
            "Course": {
                "Assessment": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true,
                    "Grade": true
                },
                "Content": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                },
                "Courses": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "List": true
                },
                "Grading": {
                    "Create": false,
                    "View": true,
                    "Edit": true
                },
                "Resources": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "Delete": true
                }
            },
            "Dashboard": {
                "Instructor": {
                    "Create": false,
                    "View": true,
                    "Edit": false
                }
            },
            "Event": {
                "Events": {
                    "Create": true,
                    "View": true,
                    "Edit": true,
                    "List": true
                }
            },
            "User": {
                "Profile": {
                    "Create": false,
                    "View": true,
                    "Edit": true
                }
            }
        },
        "createdAt": "2026-01-06T03:12:33.312Z",
        "updatedAt": "2026-01-06T03:12:33.312Z",
        "baseRoleId": "a4de2321-2740-46c9-a73b-5dd13ec4b933",
        "organizationId": "103d6e39-290e-4e8a-b051-ebbe08687c48",
        "organizationName": "Demo Testing Internal",
        "isSystemRole": false,
        "permissionCount": 50,
        "_timezone": "UTC"
    }
}