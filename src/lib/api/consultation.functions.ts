import { createServerFn } from "@tanstack/react-start";

import { consultationSchema } from "../consultation/schema";
import { runSubmitConsultation } from "../consultation/runtime.server";

// Called from the Contact form. Input is validated with the same schema the
// form uses; the handler body (and the .server modules) run only on the server.
export const submitConsultationRequest = createServerFn({ method: "POST" })
  .validator(consultationSchema)
  .handler(async ({ data }) => runSubmitConsultation(data));
