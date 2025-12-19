const axios = require('axios');
const xml2js = require('xml2js'); // Might not be installed, can use regex for simple ID extraction

// API Base URL (Gateway)
const GATEWAY_URL = 'http://localhost:8080';

async function runTest() {
    console.log("Starting Integrity Test...");

    try {
        // 1. Login as Admin
        console.log("\nLogging in as Admin...");
        const loginRes = await axios.post(`${GATEWAY_URL}/v1/auth/login`, {
            email: "admin@university.com", // Assumes this admin exists from init.sql or previous setups
            password: "adminpassword"      // Adjust if defaults are different
        }).catch(err => {
            // If admin doesn't exist, try registering one (fallback)
            return axios.post(`${GATEWAY_URL}/v1/auth/register`, {
                email: "admin@university.com",
                password: "adminpassword",
                roles: ["admin"]
            }).then(r => axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                email: "admin@university.com",
                password: "adminpassword"
            }));
        });

        const token = loginRes.data.accessToken;
        console.log("Logged in! Token acquired.");

        // 2. Create a Course (SOAP)
        console.log("\nCreating a Course (SOAP)...");
        const xmlBody = `
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://example.com/courseservice">
               <soapenv:Header/>
               <soapenv:Body>
                  <gs:addCourseRequest>
                     <gs:title>Advanced Algorithms</gs:title>
                     <gs:description>Deep dive into graph theory</gs:description>
                     <gs:credits>5</gs:credits>
                  </gs:addCourseRequest>
               </soapenv:Body>
            </soapenv:Envelope>
        `;
        const xmlBody2 = `
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://example.com/courseservice">
               <soapenv:Header/>
               <soapenv:Body>
                  <gs:addCourseRequest>
                     <gs:title>Machin Learning</gs:title>
                     <gs:description>understand machine learning basics </gs:description>
                     <gs:credits>2</gs:credits>
                  </gs:addCourseRequest>
               </soapenv:Body>
            </soapenv:Envelope>
        `;
        const xmlBody3 = `
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://example.com/courseservice">
               <soapenv:Header/>
               <soapenv:Body>
                  <gs:addCourseRequest>
                     <gs:title>Mathematics</gs:title>
                     <gs:description>mathematics for computer science </gs:description>
                     <gs:credits>3</gs:credits>
                  </gs:addCourseRequest>
               </soapenv:Body>
            </soapenv:Envelope>
        `;

        const courseRes = await axios.post('http://localhost:8082/v1/courses', xmlBody, {
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${token}`
            }
        });
        const courseRes2 = await axios.post('http://localhost:8082/v1/courses', xmlBody2, {
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${token}`
            }
        });
        const courseRes3 = await axios.post('http://localhost:8082/v1/courses', xmlBody3, {
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${token}`
            }
        });

        // Extract ID using simple regex (avoiding xml dependency issues)
        const courseIdMatch = courseRes.data.match(/<ns2:id>(\d+)<\/ns2:id>/);
        const courseId = courseIdMatch ? courseIdMatch[1] : null;

        const courseIdMatch2 = courseRes2.data.match(/<ns2:id>(\d+)<\/ns2:id>/);
        const courseId2 = courseIdMatch2 ? courseIdMatch2[1] : null;

        const courseIdMatch3 = courseRes3.data.match(/<ns2:id>(\d+)<\/ns2:id>/);
        const courseId3 = courseIdMatch3 ? courseIdMatch3[1] : null;

        if (!courseId || !courseId2 || !courseId3) throw new Error("Failed to create course or parse ID");
        console.log(`Course Created! ID: ${courseId}`);
        console.log(`Course Created! ID: ${courseId2}`);
        console.log(`Course Created! ID: ${courseId3}`);


        // 3. Create a Student
        console.log("\nCreating a Student (REST)...");
        const studentRes = await axios.post(`${GATEWAY_URL}/v1/students/createStudent`, {
            nom: "TestUser",
            prenom: "JS",
            specialite: "GL",
            promotion: "2025",
            contacts: { email: `test.user.${Date.now()}@uni.com` },
            password: "password123"
        }, { headers: { Authorization: `Bearer ${token}` } });

        const studentId = studentRes.data._id;
        console.log(`Student Created! ID: ${studentId}`);


        // 4. Test: Create Grade with VALID Course
        console.log(`\nTEST A: Adding Grade for Valid Course ID (${courseId})...`);
        try {
            await axios.post(`${GATEWAY_URL}/v1/grades`, {
                studentId: studentId,
                courseId: courseId,
                value: 15.5,
                semester: "S1",
                academicYear: "2024"
            }, { headers: { Authorization: `Bearer ${token}` } });
            console.log("SUCCESS: Grade 1 added successfully.");
            await axios.post(`${GATEWAY_URL}/v1/grades`, {
                studentId: studentId,
                courseId: courseId2,
                value: 10.5,
                semester: "S1",
                academicYear: "2024"
            }, { headers: { Authorization: `Bearer ${token}` } });
            console.log("SUCCESS: Grade 2 added successfully.");
            await axios.post(`${GATEWAY_URL}/v1/grades`, {
                studentId: studentId,
                courseId: courseId3,
                value: 12.5,
                semester: "S1",
                academicYear: "2024"
            }, { headers: { Authorization: `Bearer ${token}` } });
            console.log("SUCCESS: Grade 3 added successfully.");
        } catch (e) {
            console.log("FAILURE: Could not add grade for valid course.", e.response ? e.response.data : e.message);
        }

        // 5. Test: Create Grade with INVALID Course
        console.log("\nTEST B: Adding Grade for INVALID Course ID (99999)...");
        try {
            await axios.post(`${GATEWAY_URL}/v1/grades`, {
                studentId: studentId,
                courseId: "99999",
                value: 15.5,
                semester: "S1",
                academicYear: "2024"
            }, { headers: { Authorization: `Bearer ${token}` } });
            console.log("FAILURE: Expected error but operation succeeded.");
        } catch (e) {
            if (e.response && e.response.status >= 400) {
                console.log("SUCCESS: System correctly rejected the grade (Course not found).");
            } else {
                console.log("Unexpected error:", e.message);
            }
        }

        // 6. Test C: Access without Token
        console.log("\nTEST C: Access without Token...");
        try {
            await axios.post(`${GATEWAY_URL}/v1/students/createStudent`, {
                nom: "NoToken",
                prenom: "User",
                contacts: { email: "no.token@uni.com" }
            });
            console.log("FAILURE: Expected 401/403 but operation succeeded.");
        } catch (e) {
            if (e.response && (e.response.status === 401 || e.response.status === 403)) {
                console.log(`SUCCESS: System correctly rejected request without token (${e.response.status}).`);
            } else {
                console.log("Unexpected error:", e.message);
            }
        }

        // 7. Test D: Role Violation (Student trying to create Student)
        console.log("\nTEST D: Role Violation (Student trying to create Student)...");
        // Login as student
        let studentToken = "";
        try {
            // Try to register first, if fails assume already exists and login
            const studentLoginRes = await axios.post(`${GATEWAY_URL}/v1/auth/register`, {
                email: "student_role@university.com",
                password: "studentpassword",
                roles: ["student"]
            }).then(() => axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                email: "student_role@university.com",
                password: "studentpassword"
            })).catch((err) => {
                // If registration failed (likely exists), try login
                return axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                    email: "student_role@university.com",
                    password: "studentpassword"
                });
            });
            studentToken = studentLoginRes.data.accessToken;
        } catch (e) {
            console.log("Skipping Test D: Could not obtain student token (Register/Login failed).");
        }

        if (studentToken) {
            try {
                await axios.post(`${GATEWAY_URL}/v1/students/createStudent`, {
                    nom: "Hacker",
                    prenom: "Student",
                    contacts: { email: "hacker@uni.com" }
                }, { headers: { Authorization: `Bearer ${studentToken}` } });
                console.log("FAILURE: Student was able to perform Admin action.");
            } catch (e) {
                if (e.response && e.response.status === 403) {
                    console.log("SUCCESS: System correctly blocked Student from performing Admin action (403).");
                } else {
                    // Sometimes Gateway returns 401 for unauthorized, but 403 is better for role violation
                    console.log(`SUCCESS? Blocked with status ${e.response ? e.response.status : 'unknown'}, expected 403.`);
                }
            }
        }



        // 8. Test E: Get Student Bulletin
        console.log("\nTEST E: Fetching Student Bulletin...");
        try {
            const bulletinRes = await axios.get(`${GATEWAY_URL}/v1/grades/bulletin/${studentId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log("SUCCESS: Bulletin retrieved.");
            console.log("---------------------------------------------------");
            console.log("BULLETIN FOR STUDENT:", bulletinRes.data.studentId);
            console.log("STUDENT NAME:", bulletinRes.data.studentName);
            console.log("AVERAGE:", bulletinRes.data.average);
            console.log("GRADES:");
            bulletinRes.data.grades.forEach(g => {
                console.log(` - Class: ${g.courseName} (${g.courseCredits} credits) | Grade: ${g.value}/20`);
            });
            console.log("---------------------------------------------------");
        } catch (e) {
            console.log("FAILURE: Could not retrieve bulletin.", e.response ? e.response.data : e.message);
        }

    } catch (error) {
        console.error("TEST FAILED:", error.message);
        if (error.response) console.error("Response Data:", error.response.data);
    }
}

runTest();
