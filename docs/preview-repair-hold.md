# Preview repair hold

This incremental repair is authorized for local fictional-data preview and QA only.

- No deployment (including development Workers), production mutations, remote database access, payment-provider calls, new paid services, image generation or contact with actual people.
- Test backend handlers only with isolated, in-memory synthetic bindings; never inherit Cloudflare, payment, email or AI credentials into fixtures.
- Exercise payment recovery with simulated abandoned offers and explicit local consent only. Do not send messages.
- Do not use real family records, uploaded owner test files or existing orders.
- Existing prices, payment destinations, event attributes and entitlements stay unchanged.
- Build/check execution is limited to the provided runner and existing authorized tools. No paid external execution is authorized.
- The hold remains until explicit owner approval. Passing QA is not deployment approval.

The owner-selected still-life mapping and SHA-256 manifest must be supplied before replacing imagery. Existing unverified stock or illustrations are not substitutes. Missing assets must be reported, not generated or fetched.

Evidence must distinguish executed local tests from untested deployed behavior. A local preview cannot prove Cloudflare edge behavior or inbox delivery.
