users list page 
GET: /users?page=1&limit=10

REsponse:
{
    "code": 200,
    "status": "success",
    "message": "Users retrieved successfully",
    "data": {
        "items": [
            {
                "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                "firstName": "adminperm",
                "lastName": "",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "adminperm_",
                "password": "$2b$10$J.StBc8Y.tDoP9yVrK3Nee/Rvoi948uMyiV12BOT4gvT23e0oPgeu",
                "email": "adminperm@test.com",
                "phoneNumber": "0900748601",
                "department": ".net",
                "joinDate": "2026-01-06T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2026-01-05T08:15:56.920Z",
                "lastActive": "2026-01-06T10:32:33.197Z",
                "roles": [
                    {
                        "id": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
                        "name": "multi roles",
                        "description": null,
                        "status": true,
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "persona": "admin",
                        "baseRoleId": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "isSystemRole": false,
                        "createdAt": "2026-01-06T10:28:18.834Z",
                        "updatedAt": "2026-01-06T10:28:18.834Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "55839ca1-9442-4356-befc-e48e68a2897e",
                        "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": false,
                        "role": "multi roles",
                        "status": "active",
                        "joinedAt": "2026-01-05T08:15:57.005Z",
                        "createdAt": "2026-01-05T08:15:57.005Z",
                        "updatedAt": "2026-01-06T10:32:07.485Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            },
            {
                "userId": "5682ccf0-4696-4cc6-a0d7-61c148b3053e",
                "firstName": "instrucperm",
                "lastName": "",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "instrucperm_",
                "password": "$2b$10$J.StBc8Y.tDoP9yVrK3Nee/Rvoi948uMyiV12BOT4gvT23e0oPgeu",
                "email": "instrucperm@test.com",
                "phoneNumber": "0900748601",
                "department": ".net",
                "joinDate": "2026-01-01T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2026-01-05T08:11:12.744Z",
                "lastActive": "2026-01-05T08:12:44.227Z",
                "roles": [
                    {
                        "id": "0fef4118-f289-4153-b393-71be75baa736",
                        "name": "instructor permission testing",
                        "description": null,
                        "status": true,
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "persona": "instructor",
                        "baseRoleId": null,
                        "isSystemRole": false,
                        "createdAt": "2026-01-05T08:07:31.871Z",
                        "updatedAt": "2026-01-05T08:07:31.871Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "41c3257d-6edd-41cd-badf-3d071bf1fb62",
                        "userId": "5682ccf0-4696-4cc6-a0d7-61c148b3053e",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": false,
                        "role": "instructor permission testing",
                        "status": "active",
                        "joinedAt": "2026-01-05T08:11:12.830Z",
                        "createdAt": "2026-01-05T08:11:12.830Z",
                        "updatedAt": "2026-01-05T08:11:12.830Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            },
            {
                "userId": "e639ef1d-cb86-4c43-b239-aee9c8017d3f",
                "firstName": "nebula",
                "lastName": "coach",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "nebula_coach",
                "password": "$2b$10$uMiih.CnWM2lKdgYj9ru9elhnW0j1h0.lA36zjj8I45EJQWAHmfo.",
                "email": "nebulacoach@test.com",
                "phoneNumber": "0900748601",
                "department": ".net",
                "joinDate": "2026-01-21T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2026-01-02T15:08:51.743Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "ee32e6f9-97a0-456f-b7fa-ee2cf88c8f5e",
                        "name": "coach",
                        "description": "Coach with learner support and progress tracking permissions",
                        "status": true,
                        "organizationId": null,
                        "persona": "coach",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.166Z",
                        "updatedAt": "2025-12-24T08:21:43.166Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "a69a5373-d66e-4e09-bcd1-b23cb3651b5c",
                        "userId": "e639ef1d-cb86-4c43-b239-aee9c8017d3f",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": false,
                        "role": "coach",
                        "status": "active",
                        "joinedAt": "2026-01-02T15:08:51.830Z",
                        "createdAt": "2026-01-02T15:08:51.831Z",
                        "updatedAt": "2026-01-02T15:08:51.831Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            },
            {
                "userId": "99587516-d57d-4e04-9e2c-d2996eeebe7e",
                "firstName": "xyz",
                "lastName": "",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "xyz_",
                "password": "$2b$10$awht/PEwEWveLZ8DIjg.5eaKTpHsGXulCi279X2JmUtIkd87Y9SQC",
                "email": "xyz@test.com",
                "phoneNumber": "0900748601",
                "department": "PHP",
                "joinDate": "2026-01-27T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2026-01-02T15:04:31.783Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "0e2df49e-4975-49fa-8ffc-dbd2c2c27767",
                        "name": "inst saha",
                        "description": null,
                        "status": true,
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "persona": "instructor",
                        "baseRoleId": null,
                        "isSystemRole": false,
                        "createdAt": "2026-01-02T11:47:47.269Z",
                        "updatedAt": "2026-01-02T11:47:47.269Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "b101c3b2-cfba-4d30-b8c5-2571f29dc161",
                        "userId": "99587516-d57d-4e04-9e2c-d2996eeebe7e",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": false,
                        "role": "inst saha",
                        "status": "active",
                        "joinedAt": "2026-01-02T15:04:31.892Z",
                        "createdAt": "2026-01-02T15:04:31.892Z",
                        "updatedAt": "2026-01-02T15:04:31.892Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            },
            {
                "userId": "dc5c8bf3-db3d-4cde-87f8-4f3fecaa8cd2",
                "firstName": "abcdef",
                "lastName": "",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "abcd",
                "password": "$2b$10$ai1oBWcUJjCTHrFi2kWRAucJL6KOJX3WthsKqnnTmeQEw0xI7YcbC",
                "email": "abcd@test.com",
                "phoneNumber": "090074860111",
                "department": "PHP",
                "joinDate": "2026-01-08T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-27T10:08:25.809Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "4c0212a8-fae5-4dd5-ad67-ecf5d88a1f8a",
                        "name": "learner",
                        "description": "Learner with access to courses, content, and assessments",
                        "status": true,
                        "organizationId": null,
                        "persona": "learner",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.181Z",
                        "updatedAt": "2025-12-24T08:21:43.181Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "04a94473-2518-441f-95ae-26095626cb72",
                        "userId": "dc5c8bf3-db3d-4cde-87f8-4f3fecaa8cd2",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": false,
                        "role": "learner",
                        "status": "active",
                        "joinedAt": "2026-01-02T07:17:59.403Z",
                        "createdAt": "2026-01-02T07:17:59.402Z",
                        "updatedAt": "2026-01-02T15:03:45.781Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            },
            {
                "userId": "daed478f-08a0-4960-9be2-699cf244fa2d",
                "firstName": "lean",
                "lastName": "asd",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "asd",
                "password": "$2b$10$ZBkMj.DQiUB95NpPsXYHY.ay/fSQnXq7c.aSYsQCOEZCz9jYAEA76",
                "email": "asd@test.com",
                "phoneNumber": "+1 (255) 979-8925",
                "department": "de",
                "joinDate": "2026-01-22T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-27T10:01:20.684Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "4c0212a8-fae5-4dd5-ad67-ecf5d88a1f8a",
                        "name": "learner",
                        "description": "Learner with access to courses, content, and assessments",
                        "status": true,
                        "organizationId": null,
                        "persona": "learner",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.181Z",
                        "updatedAt": "2025-12-24T08:21:43.181Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "415cd4bb-1532-480c-8e27-f07b0dadb791",
                        "userId": "daed478f-08a0-4960-9be2-699cf244fa2d",
                        "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                        "isAdmin": false,
                        "role": "learner",
                        "status": "active",
                        "joinedAt": "2025-12-27T10:01:20.770Z",
                        "createdAt": "2025-12-27T10:01:20.770Z",
                        "updatedAt": "2026-01-02T07:41:46.625Z",
                        "organization": {
                            "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                            "name": "organization SHISPARE",
                            "address": "address",
                            "email": "shispareadmin@shispare.com",
                            "logoUrl": null,
                            "config": null,
                            "status": "active",
                            "description": null,
                            "phoneNumber": "0900748601",
                            "website": null,
                            "createdAt": "2025-12-25T13:23:33.212Z",
                            "updatedAt": "2025-12-25T13:23:33.212Z"
                        },
                        "organizationName": "organization SHISPARE"
                    }
                ]
            },
            {
                "userId": "0bae6d8d-48b7-4314-9c4e-cb077d55a96f",
                "firstName": "test",
                "lastName": "1",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "test",
                "password": "$2b$10$MTkz70W36RB7IlSa6CccRu1ZlFHf2RM7/JCCQH99iwLpfFeNIMXu.",
                "email": "test@test.com",
                "phoneNumber": "0900748601",
                "department": "de",
                "joinDate": "2026-01-21T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-26T14:15:54.075Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "name": "admin",
                        "description": "Organizational administrator with full access within organization",
                        "status": true,
                        "organizationId": null,
                        "persona": "admin",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.126Z",
                        "updatedAt": "2025-12-24T08:21:43.126Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "d674060b-64f9-4d07-869c-4bee243db058",
                        "userId": "0bae6d8d-48b7-4314-9c4e-cb077d55a96f",
                        "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                        "isAdmin": true,
                        "role": "admin",
                        "status": "active",
                        "joinedAt": "2026-01-01T15:24:58.384Z",
                        "createdAt": "2026-01-01T15:24:58.384Z",
                        "updatedAt": "2026-01-01T15:24:58.384Z",
                        "organization": {
                            "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                            "name": "organization SHISPARE",
                            "address": "address",
                            "email": "shispareadmin@shispare.com",
                            "logoUrl": null,
                            "config": null,
                            "status": "active",
                            "description": null,
                            "phoneNumber": "0900748601",
                            "website": null,
                            "createdAt": "2025-12-25T13:23:33.212Z",
                            "updatedAt": "2025-12-25T13:23:33.212Z"
                        },
                        "organizationName": "organization SHISPARE"
                    }
                ]
            },
            {
                "userId": "436a2a18-dd3c-4ffc-ba4a-a5211fa745a5",
                "firstName": "shispare",
                "lastName": "learner",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "shisparelearner",
                "password": "$2b$10$a.yXsM0dR0FoKOJt6FiQrutfbVtKk0LM4PKbn8BjPqPpTnyepQjOa",
                "email": "shisparelearner@shispare.com",
                "phoneNumber": null,
                "department": null,
                "joinDate": null,
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-26T14:14:51.935Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "4c0212a8-fae5-4dd5-ad67-ecf5d88a1f8a",
                        "name": "learner",
                        "description": "Learner with access to courses, content, and assessments",
                        "status": true,
                        "organizationId": null,
                        "persona": "learner",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.181Z",
                        "updatedAt": "2025-12-24T08:21:43.181Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "2cbb468f-7528-453e-8d9b-ca7ed20baf29",
                        "userId": "436a2a18-dd3c-4ffc-ba4a-a5211fa745a5",
                        "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                        "isAdmin": false,
                        "role": "learner",
                        "status": "active",
                        "joinedAt": "2025-12-26T14:14:52.023Z",
                        "createdAt": "2025-12-26T14:14:52.031Z",
                        "updatedAt": "2025-12-26T14:14:52.031Z",
                        "organization": {
                            "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                            "name": "organization SHISPARE",
                            "address": "address",
                            "email": "shispareadmin@shispare.com",
                            "logoUrl": null,
                            "config": null,
                            "status": "active",
                            "description": null,
                            "phoneNumber": "0900748601",
                            "website": null,
                            "createdAt": "2025-12-25T13:23:33.212Z",
                            "updatedAt": "2025-12-25T13:23:33.212Z"
                        },
                        "organizationName": "organization SHISPARE"
                    }
                ]
            },
            {
                "userId": "13c31587-a657-4207-b93c-bd1d5d0cd04a",
                "firstName": "shispare",
                "lastName": "admin",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "shispareadmin",
                "password": "$2b$10$TSdBixRnqZ/FrHINlPJHy.XhnDYOGK5OSoH9aEqZbCn4r5YaP9S9.",
                "email": "shispareadmin@shispare.com",
                "phoneNumber": null,
                "department": null,
                "joinDate": null,
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-26T14:09:26.419Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "name": "admin",
                        "description": "Organizational administrator with full access within organization",
                        "status": true,
                        "organizationId": null,
                        "persona": "admin",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.126Z",
                        "updatedAt": "2025-12-24T08:21:43.126Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "fc5d67d5-2f3c-4422-96b1-2d3e55ca155b",
                        "userId": "13c31587-a657-4207-b93c-bd1d5d0cd04a",
                        "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                        "isAdmin": true,
                        "role": "admin",
                        "status": "active",
                        "joinedAt": "2025-12-26T14:09:26.525Z",
                        "createdAt": "2025-12-26T14:09:26.525Z",
                        "updatedAt": "2025-12-26T14:09:26.525Z",
                        "organization": {
                            "organizationId": "998b022b-aebe-4e45-a68d-8878a8e3a843",
                            "name": "organization SHISPARE",
                            "address": "address",
                            "email": "shispareadmin@shispare.com",
                            "logoUrl": null,
                            "config": null,
                            "status": "active",
                            "description": null,
                            "phoneNumber": "0900748601",
                            "website": null,
                            "createdAt": "2025-12-25T13:23:33.212Z",
                            "updatedAt": "2025-12-25T13:23:33.212Z"
                        },
                        "organizationName": "organization SHISPARE"
                    }
                ]
            },
            {
                "userId": "a825bd84-e1b7-432b-88e8-4f12f150cc6f",
                "firstName": "delete1",
                "lastName": "",
                "imageUrl": null,
                "bannerUrl": null,
                "username": "delete1_",
                "password": "$2b$10$rle74bU.Cf/BZl6KqeDi7ecbwDRgb.FjppFML3/zTJBf4vAhbZVcS",
                "email": "delete1@test.com",
                "phoneNumber": "0900748601",
                "department": "PHP",
                "joinDate": "2025-12-03T00:00:00.000Z",
                "status": 1,
                "customFields": {},
                "config": {},
                "auth0UserId": null,
                "subscriptionIds": [],
                "stripeSubId": null,
                "stripeSubExpirationDate": null,
                "stripeCustomerId": null,
                "subscriptionProductNames": [
                    "free"
                ],
                "subscriptionLastWebhookTimestamp": null,
                "dateCreated": "2025-12-24T14:13:49.959Z",
                "lastActive": null,
                "roles": [
                    {
                        "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "name": "admin",
                        "description": "Organizational administrator with full access within organization",
                        "status": true,
                        "organizationId": null,
                        "persona": "admin",
                        "baseRoleId": null,
                        "isSystemRole": true,
                        "createdAt": "2025-12-24T08:21:43.126Z",
                        "updatedAt": "2025-12-24T08:21:43.126Z"
                    }
                ],
                "userOrganizations": [
                    {
                        "userOrgId": "589c70e0-b269-469e-bddc-d8589a70547a",
                        "userId": "a825bd84-e1b7-432b-88e8-4f12f150cc6f",
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "isAdmin": true,
                        "role": "admin",
                        "status": "active",
                        "joinedAt": "2025-12-24T14:35:36.501Z",
                        "createdAt": "2025-12-24T14:35:36.500Z",
                        "updatedAt": "2025-12-24T14:35:36.500Z",
                        "organization": {
                            "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                            "name": "Nebula Learning",
                            "address": "123 Learning Street, Education City",
                            "email": "contact@nebula.com",
                            "logoUrl": null,
                            "config": {},
                            "status": "active",
                            "description": "Main organization for Nebula LMS",
                            "phoneNumber": "+1-555-0123",
                            "website": "https://nebula.com",
                            "createdAt": "2025-12-24T08:21:43.198Z",
                            "updatedAt": "2025-12-24T08:21:43.198Z"
                        },
                        "organizationName": "Nebula Learning"
                    }
                ]
            }
        ],
        "total": 23,
        "page": 1,
        "limit": 10,
        "totalPages": 3,
        "_timezone": "UTC"
    }
}

---------------------------------------------------------------------------------------------------

user update API
API: POST /users/XXXXXX

payload:
{"fullName":"adminperm","email":"adminperm@test.com","phoneNumber":"0900748601","department":".net","joinDate":"2026-01-06","roleId":"0b3c3301-3b5f-4bda-9884-ba3fb08d0510","status":"active","organizationId":"1b6fcfea-af5c-4daa-8c71-e6e3194763d7"}

response:
{
    "code": 200,
    "status": "success",
    "message": "Success",
    "data": {
        "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
        "firstName": "adminperm",
        "lastName": "",
        "imageUrl": null,
        "bannerUrl": null,
        "username": "adminperm_",
        "password": "$2b$10$J.StBc8Y.tDoP9yVrK3Nee/Rvoi948uMyiV12BOT4gvT23e0oPgeu",
        "email": "adminperm@test.com",
        "phoneNumber": "0900748601",
        "department": ".net",
        "joinDate": "2026-01-06T00:00:00.000Z",
        "status": 1,
        "customFields": {},
        "config": {},
        "auth0UserId": null,
        "subscriptionIds": [],
        "stripeSubId": null,
        "stripeSubExpirationDate": null,
        "stripeCustomerId": null,
        "subscriptionProductNames": [
            "free"
        ],
        "subscriptionLastWebhookTimestamp": null,
        "dateCreated": "2026-01-05T08:15:56.920Z",
        "lastActive": "2026-01-06T10:32:33.197Z",
        "userOrganizations": [
            {
                "userOrgId": "55839ca1-9442-4356-befc-e48e68a2897e",
                "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                "isAdmin": false,
                "role": "multi roles",
                "status": "active",
                "joinedAt": "2026-01-05T08:15:57.005Z",
                "createdAt": "2026-01-05T08:15:57.005Z",
                "updatedAt": "2026-01-06T10:32:07.485Z",
                "organization": {
                    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                    "name": "Nebula Learning",
                    "address": "123 Learning Street, Education City",
                    "email": "contact@nebula.com",
                    "logoUrl": null,
                    "config": {},
                    "status": "active",
                    "description": "Main organization for Nebula LMS",
                    "phoneNumber": "+1-555-0123",
                    "website": "https://nebula.com",
                    "createdAt": "2025-12-24T08:21:43.198Z",
                    "updatedAt": "2025-12-24T08:21:43.198Z"
                }
            }
        ],
        "_timezone": "UTC"
    }
}