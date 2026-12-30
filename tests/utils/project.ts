import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";


interface GeneratedProjectOptions {
  files: number;
}

const ENTRY_POINT = "src/app.css";
const LITERALS_PER_FILE = 35;
const FILES_PER_DIRECTORY = 50;
const SEED = 1;

const COLORS = ["gray", "blue", "red", "green", "slate", "zinc", "neutral", "indigo", "amber", "emerald", "yellow", "orange", "sky", "violet", "purple", "rose", "pink", "teal", "cyan", "lime", "stone", "fuchsia"];
const SHADES = [500, 600, 100, 200, 700, 50, 300, 800, 400, 900, 950];
const SPACING = ["2", "4", "1", "3", "6", "8", "0", "5", "10", "12", "1.5", "2.5", "0.5", "16", "20", "24", "32", "40", "48", "64"];
const SIZES = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "full", "screen", "prose", "none"];
const VARIANTS = [
  "hover:",
  "focus:",
  "focus-visible:",
  "active:",
  "disabled:",
  "dark:",
  "sm:",
  "md:",
  "lg:",
  "xl:",
  "2xl:",
  "group-hover:",
  "peer-focus:",
  "data-[state=open]:",
  "aria-expanded:",
  "first:",
  "last:",
  "odd:",
  "placeholder:",
  "before:",
  "after:",
  "motion-safe:",
  "print:",
  "rtl:",
  "dark:hover:",
  "md:hover:",
  "lg:focus:",
  "sm:dark:"
];

// values early in a list are picked more often, like the common colors, spacings and variants of a real design system
const SKEW = 2;

// lists reused across files, like copy-pasted class lists in a real project
const SHARED_LISTS = 300;
const SHARED_LIST_RATIO = 0.25;

// the custom utilities only set properties that no generated class sets, so that they don't conflict with them
const ENTRY_POINT_CSS = `@import "tailwindcss";

@theme {
  --color-brand-500: #3b82f6;
  --header-height: 4rem;
}

@utility btn {
  -webkit-tap-highlight-color: transparent;
}

@utility card {
  contain: layout;
}

@utility badge {
  font-kerning: none;
}
`;

export function createGeneratedProject({ files }: GeneratedProjectOptions) {
  const random = createRandom(SEED);
  const pick = <Value>(values: readonly Value[]): Value => values[Math.floor(random() ** SKEW * values.length)];

  const utilities = getUtilities(random, pick);

  const createClassList = (length: number) => {
    const usedGroups = new Set<string>();
    const classes: string[] = [];

    // at most one utility of the same group per variant, so that most lists don't consist of conflicts
    for(let attempt = 0; classes.length < length && attempt < length * 10; attempt++){
      const variant = random() < 0.35 ? pick(VARIANTS) : "";
      const [group, createUtility] = pick(utilities);

      if(group === "component" && variant){
        continue;
      }

      if(usedGroups.has(variant + group)){
        continue;
      }

      usedGroups.add(variant + group);
      classes.push(variant + createUtility());
    }

    return classes.join(" ");
  };

  // 60% short lists, 30% medium and 10% long ones, like in a real project
  const getListLength = () => {
    const roll = random();

    if(roll < 0.6){
      return 3 + Math.floor(random() * 10);
    }

    if(roll < 0.9){
      return 12 + Math.floor(random() * 18);
    }

    return 30 + Math.floor(random() * 50);
  };

  const sharedLists = Array.from({ length: SHARED_LISTS }, () => createClassList(getListLength()));
  const getClassList = () => random() < SHARED_LIST_RATIO ? pick(sharedLists) : createClassList(getListLength());

  const projectFiles: Record<string, string> = {};

  projectFiles[ENTRY_POINT] = ENTRY_POINT_CSS;
  projectFiles["package.json"] = JSON.stringify({ name: "generated-project", private: true, type: "module" });
  projectFiles["src/cn.js"] = "export const cn = (...args) => args.filter(Boolean).join(\" \");\n";

  for(let file = 0; file < files; file++){
    const lines: string[] = [];

    for(let literals = 0; literals < LITERALS_PER_FILE;){
      // every third element passes two class lists to `cn()`, like conditional classes do
      if(lines.length % 3 === 2){
        lines.push(`      <span className={cn("${getClassList()}", active && "${getClassList()}")}>item ${lines.length}</span>`);
        literals += 2;
      } else {
        lines.push(`      <div className="${getClassList()}">item ${lines.length}</div>`);
        literals += 1;
      }
    }

    projectFiles[`src/feature-${Math.floor(file / FILES_PER_DIRECTORY)}/Component${file}.jsx`] = [
      "import { cn } from \"../cn.js\";",
      "",
      `export function Component${file}({ active }) {`,
      "  return (",
      "    <section>",
      ...lines,
      "    </section>",
      "  );",
      "}",
      ""
    ].join("\n");
  }

  return new TestDirectory(projectFiles);
}

function getUtilities(random: () => number, pick: <Value>(values: readonly Value[]) => Value): [group: string, createUtility: () => string][] {
  return [
    ["display", () => pick(["flex", "inline-flex", "grid", "block", "inline-block", "hidden", "contents", "inline"])],
    ["items", () => pick(["items-center", "items-start", "items-end", "items-baseline", "items-stretch"])],
    ["justify", () => pick(["justify-center", "justify-between", "justify-end", "justify-start", "justify-around"])],
    ["flex-direction", () => pick(["flex-col", "flex-row", "flex-col-reverse"])],
    ["flex-wrap", () => pick(["flex-wrap", "flex-nowrap"])],
    ["flex", () => pick(["flex-1", "flex-auto", "flex-none", "grow", "shrink-0"])],
    ["position", () => pick(["relative", "absolute", "fixed", "sticky"])],
    ["overflow", () => pick(["overflow-hidden", "overflow-auto", "overflow-x-auto", "overflow-y-auto"])],
    ["text-overflow", () => pick(["truncate", "text-ellipsis", "line-clamp-2", "line-clamp-3"])],
    ["whitespace", () => pick(["whitespace-nowrap", "whitespace-pre-wrap", "break-words"])],
    ["rounded", () => pick(["rounded", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl", "rounded-2xl", "rounded-full", "rounded-none"])],
    ["border-width", () => pick(["border", "border-2", "border-0", "border-t", "border-b", "border-l", "border-r"])],
    ["shadow", () => pick(["shadow", "shadow-sm", "shadow-md", "shadow-lg", "shadow-xl", "shadow-none", "shadow-[0_0_0_1px_rgba(0,0,0,0.1)]"])],
    ["font-weight", () => pick(["font-normal", "font-medium", "font-semibold", "font-bold"])],
    ["font-size", () => pick(["text-xs", "text-sm", "text-base", "text-lg", "text-xl", "text-2xl", "text-3xl", "text-4xl", "text-[13px]"])],
    ["leading", () => pick(["leading-none", "leading-tight", "leading-snug", "leading-normal", "leading-relaxed"])],
    ["tracking", () => pick(["tracking-tight", "tracking-tighter", "tracking-wide", "tracking-normal"])],
    ["transition", () => pick(["transition", "transition-colors", "transition-all", "transition-opacity", "transition-transform"])],
    ["duration", () => pick(["duration-75", "duration-100", "duration-150", "duration-200", "duration-300", "duration-500"])],
    ["ease", () => pick(["ease-in", "ease-out", "ease-in-out", "ease-linear"])],
    ["cursor", () => pick(["cursor-pointer", "cursor-default", "cursor-not-allowed"])],
    ["opacity", () => `opacity-${pick([0, 5, 10, 25, 50, 75, 90, 100])}`],
    ["z", () => `z-${pick([0, 10, 20, 30, 40, 50])}`],
    ["ring-width", () => pick(["ring", "ring-1", "ring-2", "ring-4", "ring-0"])],
    ["outline", () => pick(["outline-none", "outline", "outline-2", "outline-offset-2"])],
    ["grid-cols", () => pick([`grid-cols-${pick([1, 2, 3, 4, 5, 6, 12])}`, "grid-cols-[1fr_auto]"])],
    ["col-span", () => `col-span-${pick([1, 2, 3, 4, 6, 12, "full"])}`],
    ["select", () => pick(["select-none", "select-text", "select-all"])],
    ["pointer-events", () => pick(["pointer-events-none", "pointer-events-auto"])],
    ["screen-reader", () => pick(["sr-only", "not-sr-only"])],
    ["object", () => pick(["object-cover", "object-contain", "object-center"])],
    ["aspect", () => pick(["aspect-square", "aspect-video"])],
    ["decoration", () => pick(["underline", "no-underline", "line-through"])],
    ["case", () => pick(["uppercase", "lowercase", "capitalize", "normal-case"])],
    ["text-align", () => pick(["text-left", "text-center", "text-right"])],
    ["background", () => pick([`bg-${pick(COLORS)}-${pick(SHADES)}${random() < 0.15 ? `/${pick([10, 20, 50, 80])}` : ""}`, "bg-[#1da1f2]"])],
    ["text-color", () => `text-${pick(COLORS)}-${pick(SHADES)}`],
    ["border-color", () => `border-${pick(COLORS)}-${pick(SHADES)}`],
    ["ring-color", () => `ring-${pick(COLORS)}-${pick(SHADES)}`],
    ["gradient-from", () => `from-${pick(COLORS)}-${pick(SHADES)}`],
    ["gradient-to", () => `to-${pick(COLORS)}-${pick(SHADES)}`],
    ["padding", () => `p-${pick(SPACING)}`],
    ["padding-x", () => `px-${pick(SPACING)}`],
    ["padding-y", () => `py-${pick(SPACING)}`],
    ["padding-top", () => `pt-${pick(SPACING)}`],
    ["padding-bottom", () => `pb-${pick(SPACING)}`],
    ["margin", () => `m-${pick(SPACING)}`],
    ["margin-x", () => pick([`mx-${pick(SPACING)}`, "mx-auto"])],
    ["margin-y", () => `my-${pick(SPACING)}`],
    ["margin-top", () => `mt-${pick(SPACING)}`],
    ["margin-bottom", () => `mb-${pick(SPACING)}`],
    ["gap", () => `gap-${pick(SPACING)}`],
    ["gap-x", () => `gap-x-${pick(SPACING)}`],
    ["space-y", () => `space-y-${pick(SPACING)}`],
    ["width", () => pick([`w-${pick(SPACING)}`, "w-full", "w-auto", "w-1/2", "w-1/3", "w-screen", "w-fit", "w-[calc(100%-2rem)]", `w-[${Math.floor(random() * 600 + 20)}px]`])],
    ["height", () => pick([`h-${pick(SPACING)}`, "h-full", "h-auto", "h-screen", "h-fit", "h-[42px]"])],
    ["min-width", () => pick(["min-w-0", "min-w-full", `min-w-${pick(SPACING)}`])],
    ["min-height", () => `min-h-[${Math.floor(random() * 400 + 100)}px]`],
    ["max-height", () => "max-h-[min(80vh,600px)]"],
    ["translate-y", () => `translate-y-[${Math.floor(random() * 40)}px]`],
    ["max-width", () => `max-w-${pick(SIZES)}`],
    ["top", () => pick([`top-${pick(SPACING)}`, "top-[var(--header-height)]"])],
    ["left", () => `left-${pick(SPACING)}`],
    ["inset", () => pick(["inset-0", "inset-x-0", "inset-y-0"])],
    ["component", () => pick(["btn", "card", "badge"])]
  ];
}

// a seeded generator instead of `Math.random()`, so that the same seed creates the same project on every platform
function createRandom(seed: number) {
  let state = seed;

  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}
