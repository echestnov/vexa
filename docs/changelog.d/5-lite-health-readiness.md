- **Lite launch waits for container readiness (#5).** `make lite-dev` and published Lite launches
  now wait through Docker's bounded `starting` phase before the final strict health and provenance
  readback, avoiding a false failure when a cached build becomes healthy moments later.
