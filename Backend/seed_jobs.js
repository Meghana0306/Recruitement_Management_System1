const mongoose = require("mongoose");
const Job = require("./models/Job");
const Application = require("./models/Application");
require("dotenv").config();

async function clearJobs() {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  const jobCount = await Job.countDocuments();
  const appResult = await Application.deleteMany({});
  const jobResult = await Job.deleteMany({});

  console.log(`Removed ${jobResult.deletedCount} jobs (found ${jobCount}).`);
  console.log(`Removed ${appResult.deletedCount} related applications.`);

  process.exit(0);
}

clearJobs().catch(e => {
  console.error(e);
  process.exit(1);
});