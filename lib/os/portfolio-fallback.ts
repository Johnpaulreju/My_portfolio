import { resolveProfileConversation } from "./profile-conversation"
import { mayAskAboutProfile, profileGuard } from "./profile-intent"
import { SKILL_GROUPS } from "./content"

/** Select only published facts when a model call is unavailable. The route
 * resolves these IDs using the same catalogue and repository checks as a model answer. */
export function fallbackProfileSelection(question: string, previous: readonly string[] = [], previousFacts: readonly (readonly string[])[] = []) {
  if (profileGuard(question, previous, previousFacts)) return undefined

  // Translate common conversational phrasing into the questions the catalogue
  // already understands. Keep the subject intact for project links and follow-ups.
  const simpler = question.toLowerCase().replace(/[’‘]/g, "'").trim()
    .replace(/[?!.]+$/, "").replace(/^(?:hi|hello|hey)[!,]?\s+/, "")
    .replace(/^(?:(?:can|would|could) you (?:please )?|please )/, "")
    .replace(/^(?:explain|describe) (?:his |the )?project /, "tell me about ")
    .replace(/^tell me (?:about )?(his github (?:profile|account|handle))$/, "show me $1")
    .replace(/^(?:give me (?:a |an )?(?:(?:quick|brief|short) )?(?:rundown|overview|summary) of|walk me through|tell me a (?:little|bit) (?:more )?about|i'd (?:love|like) to (?:learn|know) more about) /, "tell me about ")
    .replace(/^(?:point me to|send me|where (?:can|could) i (?:take a look at|check out|browse|read|see)) /, "show me ")
    .replace(/\b(?:source files|codebase|source repository)\b/g, "source code")
    .replace(/\bduring his time (?:at|with)\b/g, "at")
    .replace(/\b(?:that company|that institution|that college|that organization)\b/g, "there")
    .replace(/\b(?:academic background|educational background|university studies)\b/g, "education")
    .replace(/\b(?:side projects|side-projects)\b/g, "personal projects")
  const direct = resolveProfileConversation(simpler, previous, previousFacts)
  if (direct) return direct

  const q = simpler.replace(/\b(?:john(?: ?paul)?(?: k)?(?: reju)?|jp|he)(?:'s)?\b/g, (name) => name.endsWith("'s") ? "his" : "he")
  const last = previous.at(-1)
  if (last && (last === "Previous unrelated question" || profileGuard(last)) && /\b(?:he|him|his)\b/.test(q)) return undefined

  // The conversation resolver retains the referenced project and applies its
  // normal disclosure rules, including when the current sentence is a paraphrase.
  if (/^how (?:did he implement|was|is) (?:it|this|that)(?: implemented)?$/.test(q)) {
    return resolveProfileConversation("What is its implementation?", previous, previousFacts)
  }
  if (/^where (?:was|is) he educated$/.test(q)) return { ids: ["education"] }
  if (/^(?:what(?:'s| is) his experience|what work has he done)$/.test(q)) return { ids: ["experience"] }
  if (/^(?:(?:give me a sense of|tell me about) his technical background)$/.test(q)) return { ids: ["skills"] }
  if (/^(?:which|what) of his projects (?:show|demonstrate) (?:ai|machine learning)(?: experience)?$/.test(q)) {
    return { ids: ["project-clinical-emr", "project-conversational-avatars", "project-icu-research", "project-plan0"] }
  }
  if (/^did he (?:build|work on) (?:any )?(?:products|software|projects) for (?:the )?(?:healthcare|medical) sector$/.test(q)) return { ids: ["clinical-work"] }
  if (/^(?:what has he been working on recently|what kinds of problems does he like solving)$/.test(q)) return { ids: ["profile"] }
  if (/^how (?:can|do) i (?:get in touch|contact|reach) (?:with )?the (?:person|developer|owner) who (?:made|built|owns) this (?:site|website|portfolio)$/.test(q)) return { ids: ["contact"] }
  const skill = /^(?:does|can) he (?:know|use|work with) ([a-z0-9./+# -]+)$/.exec(q)
  if (skill) {
    const group = SKILL_GROUPS.find((item) => item.items.some((entry) => entry.name.toLowerCase() === skill[1]))
    if (group) return { ids: ["skills-" + group.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")] }
  }

  if (!mayAskAboutProfile(question, previous, previousFacts)) return undefined

  if (/^(?:which|what) (?:spoken )?languages (?:can|could|does) he (?:speak|use|communicate in|work in)(?: (?:at work|professionally|(?:when (?:working|speaking)|in (?:a )?conversations?) with (?:a client|clients|his team)))?$/.test(q)) return { ids: ["languages"] }
  if (/^(?:(?:what|which) (?:technical )?(?:skills|tools|technologies|frameworks) (?:does|can) he (?:work with|bring to (?:the team|his work)|use (?:at work|in his projects))|tell me about his (?:technical background|technical skills|technology stack))$/.test(q)) return { ids: ["skills"] }
  if (/^(?:(?:which|what) (?:degrees|qualifications) (?:does he (?:hold|have)|has he (?:earned|completed))|where did he (?:go to college|earn his degrees)|tell me about his qualifications)$/.test(q)) return { ids: ["education"] }
  return undefined
}
