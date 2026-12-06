
const express = require("express");
const mongoose = require("mongoose");
const { body, validationResult } = require("express-validator");

const Student = require("../models/Student");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all student routes with JWT authentication
router.use(authMiddleware);

// Helper: validate request data
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  next();
};

// 1. GET all students (pagination, search and sorting)
router.get("/", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const search = req.query.search || "";
    const sort = req.query.sort || "enrolledAt";
    const order = req.query.order === "asc" ? 1 : -1;

    const allowedSortFields = [
      "name",
      "rollNumber",
      "email",
      "enrolledAt"
    ];

    if (!allowedSortFields.includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort field"
      });
    }

    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { rollNumber: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } }
          ]
        }
      : {};

    const totalStudents = await Student.countDocuments(filter);

    const students = await Student.find(filter)
      .sort({ [sort]: order })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      message: "Students retrieved successfully",
      count: students.length,
      totalStudents,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalStudents / limit),
        limit,
        hasNextPage: page * limit < totalStudents,
        hasPreviousPage: page > 1
      },
      data: students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve students"
    });
  }
});

// 2. GET student by ID
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve student"
    });
  }
});

// 3. POST create student
router.post(
  "/",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("rollNumber").trim().notEmpty().withMessage("Roll number is required"),
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("marks").optional().isArray().withMessage("Marks must be an array")
  ],
  checkValidation,
  async (req, res) => {
    try {
      const student = await Student.create(req.body);

      res.status(201).json({
        success: true,
        message: "Student created successfully",
        data: student
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "Roll number or email already exists"
        });
      }

      res.status(400).json({
        success: false,
        message: "Failed to create student",
        error: error.message
      });
    }
  }
);

// 4. PUT update complete student
router.put(
  "/:id",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("rollNumber").trim().notEmpty().withMessage("Roll number is required"),
    body("email").trim().isEmail().withMessage("Valid email is required")
  ],
  checkValidation,
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID"
        });
      }

      const student = await Student.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
          overwrite: false
        }
      );

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found"
        });
      }

      res.status(200).json({
        success: true,
        message: "Student updated successfully",
        data: student
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "Roll number or email already exists"
        });
      }

      res.status(400).json({
        success: false,
        message: "Failed to update student",
        error: error.message
      });
    }
  }
);

// 5. PATCH partially update student
router.patch("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const allowedFields = [
      "name",
      "rollNumber",
      "email",
      "marks",
      "isActive"
    ];

    const updates = {};

    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update"
      });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Student updated successfully",
      data: student
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Roll number or email already exists"
      });
    }

    res.status(400).json({
      success: false,
      message: "Failed to update student",
      error: error.message
    });
  }
});

// 6. DELETE student
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Student deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete student"
    });
  }
});

module.exports = router;
