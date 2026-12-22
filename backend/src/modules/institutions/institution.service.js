const InstitutionProfile = require("./institution.model");
const User = require("../users/user.model");

const createInstitution = async (data) => {
  const userExists = await User.exists({ _id: data.userId });
  if (!userExists) {
    throw new Error("Target user account not found");
  }

  const existingCode = await InstitutionProfile.exists({
    institutionCode: data.institutionCode.toUpperCase(),
  });
  if (existingCode) {
    throw new Error("Institution code already exists");
  }

  const institution = await InstitutionProfile.create({
    ...data,
    institutionCode: data.institutionCode.toUpperCase(),
  });

  return institution;
};

const getInstitutions = async (filter = {}, pagination = null) => {
  if (pagination) {
    const [data, total] = await Promise.all([
      InstitutionProfile.find(filter)
        .populate("userId", "name email username role status")
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      InstitutionProfile.countDocuments(filter),
    ]);
    return { data, total };
  }
  return InstitutionProfile.find(filter)
    .populate("userId", "name email username role status")
    .lean();
};

const getInstitutionById = async (id) => {
  return InstitutionProfile.findById(id)
    .populate("userId", "name email username role status")
    .lean();
};

const updateInstitution = async (id, updateData) => {
  if (updateData.institutionCode) {
    updateData.institutionCode = updateData.institutionCode.toUpperCase();
  }
  return InstitutionProfile.findByIdAndUpdate(id, updateData, { returnDocument: "after", runValidators: true });
};

module.exports = {
  createInstitution,
  getInstitutions,
  getInstitutionById,
  updateInstitution,
};
