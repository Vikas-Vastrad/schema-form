import { field, Field, Kind } from "./store";

export interface FormTemplate {
  name: string;
  icon: string;
  fields: () => Field[];
}

function required(kind: Kind, label: string) {
  return { ...field(kind, label), required: true };
}

const name = () => required("text", "Full name");
const email = () => required("email", "Email address");
const password = () => ({
  ...required("password", "Password"),
  hint: "Use a sample password only.",
});

export const templates: FormTemplate[] = [
  {
    name: "Registration",
    icon: "person-plus",
    fields: () => [
      name(),
      email(),
      password(),
      required("checkbox", "I agree to the terms and conditions"),
    ],
  },
  {
    name: "Login",
    icon: "box-arrow-in-right",
    fields: () => [email(), password()],
  },
  {
    name: "Contact us",
    icon: "envelope",
    fields: () => [
      name(),
      email(),
      required("text", "Subject"),
      required("textarea", "Message"),
    ],
  },
  {
    name: "Feedback",
    icon: "chat-square-heart",
    fields: () => [
      {
        ...required("radio", "How was your experience?"),
        choices: "Excellent, Good, Fair, Poor",
      },
      field("textarea", "What could we improve?"),
      field("email", "Email for follow-up"),
    ],
  },
  {
    name: "Job application",
    icon: "briefcase",
    fields: () => [
      name(),
      email(),
      required("text", "Position"),
      required("file", "Resume"),
      field("textarea", "Cover letter"),
    ],
  },
  {
    name: "Event RSVP",
    icon: "calendar-check",
    fields: () => [
      name(),
      email(),
      { ...required("radio", "Will you attend?"), choices: "Yes, No, Maybe" },
      field("text", "Dietary requirements"),
    ],
  },
];
