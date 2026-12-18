import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { formatRegistrationDetails } from "./formatRegistrationDetails.ts"

describe("formatRegistrationDetails", () => {
  it("includes all provided registration details", () => {
    assert.equal(
      formatRegistrationDetails({
        name: "Alex Doe",
        email: "alex@example.com",
        pronouns: "they/them",
        photo: "https://example.com/photo.jpeg",
        homepage: "https://example.com/",
        mastodon: "https://mastodon.social/@alex.doe",
        linkedin: "https://www.linkedin.com/in/alex.doe",
        matrix: "https://matrix.to/#/@alex.doe:matrix.im",
        github: "https://github.com/alex.doe",
        publicProfile: true,
        codeOfConductAccepted: true,
        codeOfConductInformTravelParty: true,
        needsInvitationLetter: false,
      }),
      [
        "Name: Alex Doe",
        "Email: alex@example.com",
        "Pronouns: they/them",
        "Profile photo: https://example.com/photo.jpeg",
        "Homepage: https://example.com/",
        "Mastodon: https://mastodon.social/@alex.doe",
        "LinkedIn: https://www.linkedin.com/in/alex.doe",
        "Matrix: https://matrix.to/#/@alex.doe:matrix.im",
        "GitHub: https://github.com/alex.doe",
        "Public profile: yes",
        "Code of Conduct accepted: yes",
        "Travel party informed about Code of Conduct: yes",
        "Visa invitation letter requested: no",
      ].join("\n"),
    )
  })

  it("omits unset fields and reports a disabled public profile", () => {
    assert.equal(
      formatRegistrationDetails({
        name: "Alex Doe",
        email: "alex@example.com",
        publicProfile: false,
        codeOfConductAccepted: true,
        codeOfConductInformTravelParty: true,
        needsInvitationLetter: false,
      }),
      [
        "Name: Alex Doe",
        "Email: alex@example.com",
        "Public profile: no",
        "Code of Conduct accepted: yes",
        "Travel party informed about Code of Conduct: yes",
        "Visa invitation letter requested: no",
      ].join("\n"),
    )
  })

  it("ignores unknown fields and values of unexpected types", () => {
    assert.equal(
      formatRegistrationDetails({
        name: "Alex Doe",
        email: "alex@example.com",
        code: "ABC123",
        emailVerified: true,
        homepage: { nested: "value" },
        pronouns: "",
      }),
      ["Name: Alex Doe", "Email: alex@example.com"].join("\n"),
    )
  })

  it("omits the public profile line when the value is not a boolean", () => {
    assert.equal(
      formatRegistrationDetails({
        name: "Alex Doe",
        email: "alex@example.com",
        publicProfile: "yes",
        codeOfConductAccepted: true,
        needsInvitationLetter: false,
      }),
      [
        "Name: Alex Doe",
        "Email: alex@example.com",
        "Code of Conduct accepted: yes",
        "Visa invitation letter requested: no",
      ].join("\n"),
    )
  })
})
