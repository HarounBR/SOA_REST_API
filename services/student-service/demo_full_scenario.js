const axios = require('axios');

// Configuration
const GATEWAY_URL = 'http://localhost:8080';
const COURSE_SERVICE_URL = `${GATEWAY_URL}/v1/courses`;

// Colors for console output
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    green: "\x1b[32m",
    blue: "\x1b[34m",
    cyan: "\x1b[36m",
    yellow: "\x1b[33m",
    red: "\x1b[31m"
};

const logStep = (step, title) => {
    console.log(`\n${colors.bright}${colors.cyan}=== STEP ${step}: ${title} ===${colors.reset}`);
};

const logInfo = (msg) => console.log(`${colors.blue}[INFO] ${msg}${colors.reset}`);
const logSuccess = (msg) => console.log(`${colors.green}[SUCCESS] ${msg}${colors.reset}`);
const logResult = (label, data) => console.log(`${colors.yellow} > ${label}:${colors.reset}`, data);

async function runDemo() {
    console.log(`${colors.bright}${colors.green}
    #########################################################
    #             DEMO SCENARIO: UNIVERSITY SOA             #
    #########################################################
    ${colors.reset}`);

    let adminToken, teacherToken, studentToken;
    let courseIds = {};
    let studentIds = {};

    try {
        // =================================================================
        // ACT 1: ADMINISTRATION (Auth & Setup)
        // =================================================================
        logStep(1, "Establish Administration");

        // 1.1 Login as Admin (or create if doesn't exist)
        logInfo("Logging in as System Administrator...");
        let adminLogin;
        try {
            adminLogin = await axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                email: "admin@university.com",
                password: "adminpassword"
            });
        } catch (e) {
            // Admin doesn't exist, create it
            logInfo("Admin not found, creating admin account...");
            await axios.post(`${GATEWAY_URL}/v1/auth/register`, {
                email: "admin@university.com",
                password: "adminpassword",
                roles: ["admin"]
            });
            adminLogin = await axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                email: "admin@university.com",
                password: "adminpassword"
            });
        }
        adminToken = adminLogin.data.accessToken;
        logSuccess("Admin Authenticated.");

        // 1.2 Create/Login Teacher
        logInfo("Registering/Logging in Professor Turing...");
        try {
            await axios.post(`${GATEWAY_URL}/v1/auth/register`, {
                email: "turing@university.com",
                password: "teacherpass",
                roles: ["teacher"]
            });
        } catch (e) { /* Ignore if exists */ }

        const teacherLogin = await axios.post(`${GATEWAY_URL}/v1/auth/login`, {
            email: "turing@university.com",
            password: "teacherpass"
        });
        teacherToken = teacherLogin.data.accessToken;
        logSuccess("Teacher Authenticated.");

        // =================================================================
        // ACT 2: COURSE MANAGEMENT (SOAP)
        // =================================================================
        logStep(2, "Curriculum Definition (SOAP Service)");

        const courses = [
            { title: "Distributed Systems", desc: "Microservices and RPC", credits: 5 },
            { title: "Cloud Computing", desc: "AWS and Docker", credits: 4 },
            { title: "Soft Skills", desc: "Communication", credits: 2 }
        ];

        for (const c of courses) {
            logInfo(`Creating Course: ${c.title}...`);
            const xml = `
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://example.com/courseservice">
               <soapenv:Header/>
               <soapenv:Body>
                  <gs:addCourseRequest>
                     <gs:title>${c.title}</gs:title>
                     <gs:description>${c.desc}</gs:description>
                     <gs:credits>${c.credits}</gs:credits>
                  </gs:addCourseRequest>
               </soapenv:Body>
            </soapenv:Envelope>
        `;

            const res = await axios.post(COURSE_SERVICE_URL, xml, {
                headers: { 'Content-Type': 'text/xml', 'Authorization': `Bearer ${adminToken}` }
            });

            const match = res.data.match(/<ns2:id>(\d+)<\/ns2:id>/);
            if (match) {
                courseIds[c.title] = match[1];
                logSuccess(`Created '${c.title}' with ID: ${match[1]}`);
            }
        }

        // =================================================================
        // ACT 3: STUDENT ENROLLMENT (REST)
        // =================================================================
        logStep(3, "Student Enrollment");

        const students = [
            { nom: "Connor", prenom: "Sarah", email: "sarah.connor@uni.com", pass: "skynet" },
            { nom: "Anderson", prenom: "Thomas", email: "neo@uni.com", pass: "matrix" }
        ];

        for (const s of students) {
            logInfo(`Registering Student: ${s.prenom} ${s.nom}...`);
            // Create in Student Service (Admin action)
            const res = await axios.post(`${GATEWAY_URL}/v1/students/createStudent`, {
                nom: s.nom,
                prenom: s.prenom,
                specialite: "Computer Science",
                promotion: "2025",
                contacts: { email: s.email },
                password: s.pass
            }, { headers: { Authorization: `Bearer ${adminToken}` } });

            studentIds[s.prenom] = res.data._id;
            logSuccess(`Registered ${s.prenom} with ID: ${res.data._id}`);

            // Ensure they have an Auth account (if manual sync is needed, usually logic is inside service, assuming ok)
            // We'll simulate them logging in later.
        }

        // =================================================================
        // ACT 4: GRADING PROCESS (Professor Action)
        // =================================================================
        logStep(4, "Grading Session via Professor Turing");

        const sarahId = studentIds["Sarah"];
        const thomasId = studentIds["Thomas"];

        // Grade Sarah
        const gradesToAdd = [
            { s: sarahId, c: courseIds["Distributed Systems"], v: 16.5, sem: "S1" }, // Weighted: 16.5 * 5
            { s: sarahId, c: courseIds["Cloud Computing"], v: 18.0, sem: "S1" },     // Weighted: 18.0 * 4
            { s: sarahId, c: courseIds["Soft Skills"], v: 12.0, sem: "S1" },         // Weighted: 12.0 * 2

            // Grade Thomas (He struggles with Soft Skills initially)
            { s: thomasId, c: courseIds["Distributed Systems"], v: 14.0, sem: "S1" },
            { s: thomasId, c: courseIds["Soft Skills"], v: 8.0, sem: "S1" }
        ];

        for (const g of gradesToAdd) {
            await axios.post(`${GATEWAY_URL}/v1/grades`, {
                studentId: g.s,
                courseId: g.c,
                value: g.v,
                semester: g.sem,
                academicYear: "2024-2025"
            }, { headers: { Authorization: `Bearer ${teacherToken}` } });
        }
        logSuccess("All initial grades submitted by Professor.");

        // Modification: Thomas retakes exam or teacher corrects grade
        logInfo("Correction: Updating Thomas's Soft Skills grade...");
        // Need to find the grade ID first. 
        // For demo simplicity, we fetch his grades to find the ID.
        const neoGrades = await axios.get(`${GATEWAY_URL}/v1/grades/student/${thomasId}`, {
            headers: { Authorization: `Bearer ${teacherToken}` }
        });
        const softSkillGrade = neoGrades.data.grades.find(g => g.courseId == courseIds["Soft Skills"]);

        if (softSkillGrade) {
            await axios.put(`${GATEWAY_URL}/v1/grades/${softSkillGrade.id}`, {
                value: 11.5 // He passed!
            }, { headers: { Authorization: `Bearer ${teacherToken}` } });
            logSuccess("Grade updated from 8.0 to 11.5");
        }

        // =================================================================
        // ACT 5: THE RESULTS (Bulletin & Stats)
        // =================================================================
        logStep(5, "Student Portal & Analytics");

        // 5.1 Sarah checks her Bulletin
        logInfo("Simulating Student Login: Sarah Connor...");
        // Assuming we can login as student
        let sarahToken = "";
        try {
            const createdLogin = await axios.post(`${GATEWAY_URL}/v1/auth/login`, {
                email: "sarah.connor@uni.com",
                password: "null" // Password handling depends on implementation, using Admin token for fetching if login complex
            });
            sarahToken = createdLogin.data.accessToken;
        } catch (e) { /* If login logic varies, we fallback to Admin token for demo viewing */ }

        // Use Admin token if student login setup is complex in this script
        const viewToken = sarahToken || adminToken;

        logInfo("Fetching COMPREHENSIVE BULLETIN for Sarah...");
        const bulletin = await axios.get(`${GATEWAY_URL}/v1/grades/bulletin/${sarahId}`, {
            headers: { Authorization: `Bearer ${viewToken}` }
        });

        console.log(`${colors.yellow}------------------------------------------------${colors.reset}`);
        console.log(`${colors.bright} OFFICIAL TRANSCRIPT: ${bulletin.data.studentName} ${colors.reset}`);
        console.log(`${colors.yellow}------------------------------------------------${colors.reset}`);
        bulletin.data.grades.forEach(g => {
            console.log(`Course: ${g.courseName.padEnd(25)} | Credits: ${g.courseCredits} | Grade: ${g.value}/20`);
        });
        console.log(`${colors.yellow}------------------------------------------------${colors.reset}`);
        console.log(`${colors.bright}${colors.green} WEIGHTED AVERAGE (GPA): ${bulletin.data.average.toFixed(2)} / 20 ${colors.reset}`);
        console.log(`${colors.yellow}------------------------------------------------${colors.reset}`);


        // 5.2 Admin checks Course Stats
        logInfo("Analyzing Course Performance: Distributed Systems...");
        const courseStats = await axios.get(`${GATEWAY_URL}/v1/grades/course/${courseIds["Distributed Systems"]}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });

        logResult("Class Average", courseStats.data.average.toFixed(2));
        logResult("Total Students", courseStats.data.totalStudents);

        // =================================================================
        // ACT 6: ADMINISTRATIVE ACTIONS (Student Removal)
        // =================================================================
        logStep(6, "Administrative Actions");

        logInfo("Admin decides to remove Thomas Anderson from the system...");

        // First, delete all grades for this student
        logInfo("Removing all academic records (grades) for Thomas...");
        const thomasGradesForDeletion = await axios.get(`${GATEWAY_URL}/v1/grades/student/${thomasId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });

        for (const grade of thomasGradesForDeletion.data.grades) {
            await axios.delete(`${GATEWAY_URL}/v1/grades/${grade.id}`, {
                headers: { Authorization: `Bearer ${adminToken}` }
            });
        }
        logSuccess(`Deleted ${thomasGradesForDeletion.data.grades.length} grade record(s).`);

        // Then delete the student
        await axios.delete(`${GATEWAY_URL}/v1/students/deleteStudent/${thomasId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        logSuccess(`Student Thomas Anderson (ID: ${thomasId}) has been removed from the system.`);

        console.log(`\n${colors.bright}${colors.green}DEMO COMPLETED SUCCESSFULLY.${colors.reset}\n`);

    } catch (error) {
        console.error(`${colors.red}DEMO FAILED:${colors.reset}`, error.message);
        if (error.response) console.error("Details:", error.response.data);
    }
}

runDemo();
