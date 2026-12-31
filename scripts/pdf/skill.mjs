// What differs between the skills that use this engine. The command file of a skill gives its profile once, before anything runs.
//
//   name            the command, as messages name it: "kt" for the command of kt
//   entry           the path of the command file. Its first comment is the help
//   template        the folder that "new" copies into a work folder
//   expected        topics the strict check wants made by a ready page, or explained in ownDesign of project.json
//   checkComplete   is anything missing in the full version
//   checkShort      is anything missing in the short version
//   steps           the kinds of problems, in the order "next" asks to fix them: [[title, [ids]], ...]
//   start           what "next" says while the pages are still the sample: {title, lines: (me, folder) => [...]}
//   handOver        the last lines of "next": a text, or ({work, runs}) => [texts]
//   artifact        the name of the document on a pull request. Without it nobody is told to publish
//   patterns        ready pages of the skill itself, made like makePatterns of patterns.mjs
//   words           fixed words of the skill itself: {en: {...}, ru: {...}}
//   origins         more values of "from", each with its icon: {change: 'file-text'}
//   commands        more commands: {name: async (arguments, {option}) => exit code}
//   sketch          true if a page may show a screen that is not built yet, marked as a sketch
//   states          more marks beside "problem" and "intended", each [icon, tone]. A block takes one as its status. Their words: words.<language>.states
//   pageOptions     more options of page(...), as names
//   page            what they mean: (options, {problem, title}) => ({marks: [names of states shown under the title], record: {kept with the page}})
//   series          pages that belong together and may look alike in a row: (page) => the name of the row, or nothing
//   early           (page) => may it show code before the tree of the files
//   settings        more settings of project.json that may be left out
//   reasons         those of them that are {name: 'a reason in words'}
//   notCode         files of the repository that are not its code: ({work, project, repo}) => (file) => true or false, or nothing
//   screens         false if the document need not show the screens that the code draws
//   finishPages     runs when every page is written and none is checked yet, to fill in what only the whole tells: ({pages, kit, project, work, short}) => {}
//   prepare         runs before the pages are written: ({work, project, source, say}) => {}
//   checkPages      runs when they are written: ({pages, project, source, work, say, plain, mode, short}) => {}
//   next            one more step of "next", before the pages are looked at: async ({work, folder, me, runs}) => ({title, lines}) or nothing
//   built           runs after a build that made the document: ({work, out, runs}) => {}
//   checkName       decides about a name in code type: (name, page, say, usual) => {}. usual(say) is the check against the code

export const skill = {}
/** Sets the profile. A later call replaces single fields. */
export const use = (profile) => Object.assign(skill, profile)
