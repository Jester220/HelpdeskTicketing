/**
 * Foundation endpoint to verify temporary auth middleware (`req.user`).
 */
function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

module.exports = {
  getCurrentUser,
};
