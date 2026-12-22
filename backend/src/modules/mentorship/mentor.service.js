const MentorAssignment = require("./mentor-assignment.model");
const StudentProfile = require("../students/student.model");
const FacultyProfile = require("../faculty/faculty.model");
const ParentProfile = require("../parents/parent.model");
const { assertFacultyAvailableForAssignment } = require("../faculty/faculty.service");

/**
 * Assigns or updates a student's mentor for an academic year.
 * Only ADMIN or authorized staff can assign mentors.
 */
const assignMentor = async ({
  mentorId,
  studentId,
  academicYearId,
  monitoringCategory = "NORMAL",
  notes,
  assignedBy,
}) => {
  await assertFacultyAvailableForAssignment(mentorId);

  const student = await StudentProfile.findById(studentId);
  if (!student) {
    throw new Error("Student profile not found");
  }

  const assignment = await MentorAssignment.findOneAndUpdate(
    { studentId, academicYearId },
    {
      mentorId,
      studentId,
      academicYearId,
      monitoringCategory,
      notes,
      assignedBy,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  ).populate("mentorId", "facultyId department userId")
   .populate("studentId", "nameEnglish registrationNumber classId house disciplineScore");

  // Keep StudentProfile.mentorId in sync
  await StudentProfile.findByIdAndUpdate(studentId, { mentorId });

  return assignment;
};

/**
 * Retrieves all mentees assigned to the authenticated Faculty.
 */
const getMyMentees = async (userId) => {
  const faculty = await FacultyProfile.findOne({ userId });
  if (!faculty) {
    throw new Error("Faculty profile not found for user");
  }

  return MentorAssignment.find({ mentorId: faculty._id })
    .populate({
      path: "studentId",
      select: "nameEnglish registrationNumber classId house disciplineScore skills parentUserId",
      populate: { path: "classId", select: "name code" },
    })
    .populate("academicYearId", "yearName yearCode")
    .sort({ monitoringCategory: -1, createdAt: -1 });
};

/**
 * Updates a mentee's monitoring category and/or notes.
 * Enforces that only the assigned mentor or an ADMIN can update.
 */
const updateMenteeMonitoring = async (assignmentId, reqUser, { monitoringCategory, notes }) => {
  if (reqUser.role === "FACULTY") {
    await assertFacultyAvailableForAssignment(reqUser.userId || reqUser.id || reqUser.facultyId);
  }

  const assignment = await MentorAssignment.findById(assignmentId);
  if (!assignment) {
    throw new Error("Mentor assignment not found");
  }

  if (reqUser.role !== "ADMIN") {
    const faculty = await FacultyProfile.findOne({ userId: reqUser.userId });
    if (!faculty || !assignment.mentorId.equals(faculty._id)) {
      const err = new Error("Unauthorized: you are not the assigned mentor for this student");
      err.statusCode = 403;
      throw err;
    }
  }

  if (monitoringCategory) {
    assignment.monitoringCategory = monitoringCategory;
  }
  if (typeof notes === "string") {
    assignment.notes = notes;
  }

  await assignment.save();
  return assignment.populate("studentId", "nameEnglish registrationNumber classId house disciplineScore");
};

/**
 * Retrieves mentor assignment for a student.
 * Validates requester's relationship (Student self, Parent child, or assigned Faculty).
 */
const getStudentMentor = async (studentId, reqUser) => {
  if (reqUser.role === "STUDENT") {
    if (!reqUser.studentId || reqUser.studentId.toString() !== studentId.toString()) {
      const err = new Error("Access denied: students can only access their own mentor information");
      err.statusCode = 403;
      throw err;
    }
  } else if (reqUser.role === "PARENT") {
    const parent = await ParentProfile.findOne({ userId: reqUser.userId });
    if (!parent || !parent.studentIds.map((id) => id.toString()).includes(studentId.toString())) {
      const err = new Error("Access denied: student is not linked to your parent account");
      err.statusCode = 403;
      throw err;
    }
  } else if (reqUser.role === "FACULTY") {
    const faculty = await FacultyProfile.findOne({
      $or: [{ userId: reqUser.userId || reqUser.id }, { _id: reqUser.facultyId }],
    });
    if (!faculty) {
      const err = new Error("Faculty profile not found");
      err.statusCode = 403;
      throw err;
    }
    const isMentor = await MentorAssignment.exists({ studentId, mentorId: faculty._id });
    if (!isMentor) {
      const err = new Error("Access denied: You are not assigned as mentor for this student");
      err.statusCode = 403;
      throw err;
    }
  }

  const assignment = await MentorAssignment.findOne({ studentId })
    .populate({
      path: "mentorId",
      select: "facultyId department userId",
      populate: { path: "userId", select: "name email mobile" },
    })
    .populate("academicYearId", "yearName yearCode");

  return assignment;
};

/**
 * Adds a mentorship note / observation for an assigned mentee.
 */
const addMentorshipNote = async (studentId, reqUser, { note, category = "GENERAL" }) => {
  if (!note || !note.trim()) {
    const err = new Error("Note content is required");
    err.statusCode = 400;
    throw err;
  }

  let assignment = null;

  if (reqUser.role === "FACULTY") {
    await assertFacultyAvailableForAssignment(reqUser.userId || reqUser.id || reqUser.facultyId);
    const faculty = await FacultyProfile.findOne({
      $or: [{ userId: reqUser.userId || reqUser.id }, { _id: reqUser.facultyId }],
    });
    if (!faculty) {
      const err = new Error("Faculty profile not found");
      err.statusCode = 403;
      throw err;
    }

    assignment = await MentorAssignment.findOne({ studentId, mentorId: faculty._id });
    if (!assignment) {
      const err = new Error("Access denied: You are not assigned as mentor for this student");
      err.statusCode = 403;
      throw err;
    }
  } else if (reqUser.role === "ADMIN") {
    assignment = await MentorAssignment.findOne({ studentId });
    if (!assignment) {
      const err = new Error("Mentor assignment not found for this student");
      err.statusCode = 404;
      throw err;
    }
  } else {
    const err = new Error("Forbidden: Only mentors or administrators can add mentorship notes");
    err.statusCode = 403;
    throw err;
  }

  const noteEntry = {
    note: note.trim(),
    category: category || "GENERAL",
    createdAt: new Date(),
    createdBy: reqUser.userId || reqUser.id,
  };

  if (!Array.isArray(assignment.notesHistory)) {
    assignment.notesHistory = [];
  }
  assignment.notesHistory.push(noteEntry);
  assignment.notes = note.trim();

  await assignment.save();

  return MentorAssignment.findById(assignment._id)
    .populate({
      path: "studentId",
      select: "nameEnglish registrationNumber classId house disciplineScore",
      populate: { path: "classId", select: "name code" },
    })
    .populate("mentorId", "facultyId department")
    .populate("academicYearId", "yearName yearCode")
    .lean();
};

module.exports = {
  assignMentor,
  getMyMentees,
  updateMenteeMonitoring,
  getStudentMentor,
  addMentorshipNote,
};
