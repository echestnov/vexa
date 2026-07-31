- **Opt-in Alloy.Meeting product identity.** Set `ALLOY_BRANDING=1` to build and run
  human-facing Terminal, default meeting participant, Lite, MCP/transcription, and Chrome extension
  surfaces as `Alloy.Meeting`. Disabled builds remain Vexa, and technical compatibility identifiers
  are unchanged.
- **Terminal production dependency security refresh.** Patched Next.js, Auth.js, PostCSS, Sharp,
  and UUID dependency paths; the production npm audit now reports zero known vulnerabilities.
- **Lite workload cleanup.** The process runtime now waits for self-completing workloads
  independently of later API polls, so stopped meeting bots do not remain as zombie processes.
- **Release fixture isolation.** Candidate-image-map tests now clear inherited Git repository
  routing before creating fixture commits, preventing hooks from overwriting the caller's identity.
