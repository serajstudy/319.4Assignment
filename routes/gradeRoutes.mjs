import express from "express";
import db from "../db/conn.mjs";
import { ObjectId } from "mongodb";

const router = express.Router();

router
  .route("/")
  //  @route: GET /api/grades
  //  @desc: Get All Grades
  //  @access: Public
  .get(async (req, res) => {
    // 1.   Choose Collection
    let grades = await db.collection("grades");

    // 2.   Perform an action
    let result = await grades.find({}).limit(10).toArray();

    // 3.   Return results
    res.json(result);
  })
  //  @route: POST /api/grades
  //  @desc: Create New Grade Entry
  //  @access: Public
  .post(async (req, res) => {
    let { class_id, learner_id, scores } = req.body;

    if (class_id && learner_id && scores) {
      let grades = await db.collection("grades");

      let result = await grades.insertOne({ scores, learner_id, class_id });

      res.status(201).json(result);
    } else {
      res.status(400).json({ msg: "❌ Insufficient Data" });
    }
  });

//  @route: GET /api/grades/:id
//  @desc: Get Grades by ID
//  @access: Public
router.route("/:id").get(async (req, res) => {
  // Create filterable object
  let query = { _id: new ObjectId(req.params.id) };

  // Choose collection
  let grades = await db.collection("grades");

  // Perform acrion
  let results = await grades.find(query).toArray();

  // Return results
  if (results.length == 0) res.status(404).json({ msg: "❌ Grade Not Found!" });
  else res.json(results);
});

//  @route: GET /api/grades/:id/learner
//  @desc: Get Grades by learner ID
//  @access: Public
router.route("/:id/learner").get(async (req, res) => {
  let query = { learner_id: Number(req.params.id) };

  // Choose collection
  let grades = await db.collection("grades");

  // Perform an action
  let results = await grades.find(query).limit(5).toArray();

  //Return the results
  if (results.length == 0)
    res.status(404).json({ msg: "❌ Learner Not Found" });
  else res.json(results);
});

//  @route: GET /api/grades/:id/class
//  @desc: Get Grades by class ID
//  @access: Public
router.route("/:id/class").get(async (req, res) => {
  let query = { class_id: Number(req.params.id) };

  let grades = await db.collection("grades");

  let results = await grades.find(query).limit(10).toArray();

  if (results.length == 0) res.status(404).json({ msg: `❌ Class Not Found` });
  else res.json(results);
});

//  @route: GET /api/grades/:classId/class/:learnerId/learner
//  @desc: Get Grades by class & learner ID
//  @access: Public
router.route("/:classId/class/:learnerId/learner").get(async (req, res) => {
  let query = {
    $and: [
      { class_id: Number(req.params.classId) },
      { learner_id: Number(req.params.learnerId) },
    ],
  };

  let grades = await db.collection("grades");

  let results = await grades.find(query).limit(10).toArray();

  if (results.length == 0)
    res.status(404).json({ msg: `❌ Class/learner Not Found` });
  else res.json(results);
});


// Assignment

// Create a GET route at /grades/stats

router
  .route("/grades/stats")
  .get(async (req, res) => {
    let grades = db.collection("grades");

    let result = await grades.aggregate([
      // group by learner to compute average score
      {
        $group: {
          _id: "$learner_id",
          weightedAvg: { $avg: "$score" }   // adjust formula if you have weights
        }
      },
      // count total learners and those above 70
      {
        $group: {
          _id: null,
          totalLearners: { $sum: 1 },
          above70: { $sum: { $cond: [{ $gt: ["$weightedAvg", 70] }, 1, 0] } }
        }
      },
      // calculate percentage
      {
        $project: {
          _id: 0,
          totalLearners: 1,
          above70: 1,
          percentAbove70: {
            $multiply: [
              { $divide: ["$above70", "$totalLearners"] },
              100
            ]
          }
        }
      }
    ]).toArray();

    res.json(result[0] || {});
  });






export default router;
