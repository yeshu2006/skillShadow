import { Credential } from '../models/Credential.js';

export async function verifyCredentialPublic(req, res) {
  const credential = await Credential.findOne({ credentialId: req.params.id.trim() }).lean();
  if (!credential) {
    return res.status(404).json({
      verified: false,
      error: 'Credential ID not found in SkillShadow registry.',
    });
  }

  // Expose ONLY verification fields — never private emails, resumes, or raw code
  res.json({
    verified: !credential.revoked,
    credential: {
      credentialId: credential.credentialId,
      candidateName: credential.candidateName,
      targetRole: credential.targetRole,
      competenciesDemonstrated: credential.competenciesDemonstrated,
      assessmentDate: credential.assessmentDate,
      assessmentMethodology: credential.assessmentMethodology,
      relevantAssessments: credential.relevantAssessments,
      verificationUrl: credential.verificationUrl,
      issuerNotice: credential.issuerNotice,
      revoked: credential.revoked,
    },
  });
}
