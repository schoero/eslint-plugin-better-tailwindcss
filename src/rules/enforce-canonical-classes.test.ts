import { describe, expect, it } from "vitest";

import { enforceCanonicalClasses } from "better-tailwindcss:rules/enforce-canonical-classes.js";
import { eslint } from "better-tailwindcss:tests/utils/eslint.js";
import { lint, TEST_SYNTAXES } from "better-tailwindcss:tests/utils/lint.js";
import { css } from "better-tailwindcss:tests/utils/template.js";
import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";
import { values } from "better-tailwindcss:tests/utils/values.js";
import { getTailwindCSSVersion } from "better-tailwindcss:tests/utils/version.js";
import { MatcherType, SelectorKind } from "better-tailwindcss:types/rule.js";

import { getDefaultSelectors } from "../api/defaults.js";
import eslintPluginBetterTailwindcss from "../configs/config.js";


describe.runIf(getTailwindCSSVersion().major >= 4)(enforceCanonicalClasses.name, () => {

  it.each(["__proto__", "constructor", "toString"])("should leave selected %s strings unchanged", className => {
    lint(enforceCanonicalClasses, {
      valid: [
        {
          jsx: `const key = "${className}";`,

          files: {
            "app.css": css`
              @import "tailwindcss";
            `
          },
          settings: {
            "better-tailwindcss": {
              entryPoint: "app.css",
              selectors: [
                ...getDefaultSelectors(),
                {
                  kind: SelectorKind.Variable,
                  match: [{ type: MatcherType.String }],
                  name: ".*"
                }
              ]
            }
          }
        }
      ]
    });
  });

  it.each(["__proto__", "constructor", "toString"])("should ignore %s while canonicalizing other classes", className => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          html: `<img class="${className} [color:red]/100" />`,
          htmlOutput: `<img class="${className} text-[red]" />`,
          jsx: `() => <img class="${className} [color:red]/100" />`,
          jsxOutput: `() => <img class="${className} text-[red]" />`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "text-[red]",
              className: "[color:red]/100"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            ignore: [`^${className}$`]
          }]
        }
      ]
    });
  });

  it("should preserve prototype property names while canonicalizing and collapsing other classes", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          html: `<img class="__proto__ constructor toString [color:red]/100 w-10 h-10" />`,
          htmlOutput: `<img class="__proto__ constructor toString text-[red] size-10 " />`,
          jsx: `() => <img class="__proto__ constructor toString [color:red]/100 w-10 h-10" />`,
          jsxOutput: `() => <img class="__proto__ constructor toString text-[red] size-10 " />`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.single, {
                canonicalClass: "text-[red]",
                className: "[color:red]/100"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should convert unnecessary arbitrary value to canonical class", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="[color:red]/100" />`,
          angularOutput: `<img class="text-[red]" />`,
          html: `<img class="[color:red]/100" />`,
          htmlOutput: `<img class="text-[red]" />`,
          jsx: `() => <img class="[color:red]/100" />`,
          jsxOutput: `() => <img class="text-[red]" />`,
          svelte: `<img class="[color:red]/100" />`,
          svelteOutput: `<img class="text-[red]" />`,
          vue: `<template><img class="[color:red]/100" /></template>`,
          vueOutput: `<template><img class="text-[red]" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "text-[red]",
              className: "[color:red]/100"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should convert multiple unnecessary arbitrary values to canonical classes", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="[@media_print]:flex [color:red]/50" />`,
          angularOutput: `<img class="print:flex text-[red]/50" />`,
          html: `<img class="[@media_print]:flex [color:red]/50" />`,
          htmlOutput: `<img class="print:flex text-[red]/50" />`,
          jsx: `() => <img class="[@media_print]:flex [color:red]/50" />`,
          jsxOutput: `() => <img class="print:flex text-[red]/50" />`,
          svelte: `<img class="[@media_print]:flex [color:red]/50" />`,
          svelteOutput: `<img class="print:flex text-[red]/50" />`,
          vue: `<template><img class="[@media_print]:flex [color:red]/50" /></template>`,
          vueOutput: `<template><img class="print:flex text-[red]/50" /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.single, {
                canonicalClass: "print:flex",
                className: "[@media_print]:flex"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.single, {
                canonicalClass: "text-[red]/50",
                className: "[color:red]/50"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should not suggest a canonical class when it matches the enclosing utility name", () => {
    lint(enforceCanonicalClasses, {
      valid: [
        {
          css: css`
            @utility default-transition {
              @apply transition-all duration-800;
            }
          `,

          files: {
            "styles.css": css`
              @import "tailwindcss";

              @utility default-transition {
                @apply transition-all duration-800;
              }
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should not suggest a canonical class when it matches the enclosing utility name with a prefix", () => {
    lint(enforceCanonicalClasses, {
      valid: [
        {
          css: css`
            @utility toggle {
              @apply tw:border-b tw:border-dashed tw:border-current;
            }
          `,

          files: {
            "styles.css": css`
              @import "tailwindcss" prefix(tw);

              @utility toggle {
                @apply tw:border-b tw:border-dashed tw:border-current;
              }
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should still suggest canonical classes inside utility blocks when output differs", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          css: css`
            @utility not-size {
              @apply w-10 h-10;
            }
          `,
          cssOutput: css`
            @utility not-size {
              @apply size-10 ;
            }
          `,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should collapse multiple utilities into a single utility", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="w-10 flex h-10 top-0 underline right-0 bottom-0 left-0" />`,
          angularOutput: `<img class="size-10 flex  inset-0 underline   " />`,
          html: `<img class="w-10 flex h-10 top-0 underline right-0 bottom-0 left-0" />`,
          htmlOutput: `<img class="size-10 flex  inset-0 underline   " />`,
          jsx: `() => <img class="w-10 flex h-10 top-0 underline right-0 bottom-0 left-0" />`,
          jsxOutput: `() => <img class="size-10 flex  inset-0 underline   " />`,
          svelte: `<img class="w-10 flex h-10 top-0 underline right-0 bottom-0 left-0" />`,
          svelteOutput: `<img class="size-10 flex  inset-0 underline   " />`,
          vue: `<template><img class="w-10 flex h-10 top-0 underline right-0 bottom-0 left-0" /></template>`,
          vueOutput: `<template><img class="size-10 flex  inset-0 underline   " /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "inset-0",
                classNames: "top-0, right-0, bottom-0, left-0"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "inset-0",
                classNames: "top-0, right-0, bottom-0, left-0"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "inset-0",
                classNames: "top-0, right-0, bottom-0, left-0"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "inset-0",
                classNames: "top-0, right-0, bottom-0, left-0"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        },
        {
          angular: `<img class="w-10 h-10 flex" />`,
          angularOutput: `<img class="size-10  flex" />`,
          html: `<img class="w-10 h-10 flex" />`,
          htmlOutput: `<img class="size-10  flex" />`,
          jsx: `() => <img class="w-10 h-10 flex" />`,
          jsxOutput: `() => <img class="size-10  flex" />`,
          svelte: `<img class="w-10 h-10 flex" />`,
          svelteOutput: `<img class="size-10  flex" />`,
          vue: `<template><img class="w-10 h-10 flex" /></template>`,
          vueOutput: `<template><img class="size-10  flex" /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should convert size correctly", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="w-[20px] h-[20px]" />`,
          angularOutput: `<img class="size-5 " />`,
          html: `<img class="w-[20px] h-[20px]" />`,
          htmlOutput: `<img class="size-5 " />`,
          jsx: `() => <img class="w-[20px] h-[20px]" />`,
          jsxOutput: `() => <img class="size-5 " />`,
          svelte: `<img class="w-[20px] h-[20px]" />`,
          svelteOutput: `<img class="size-5 " />`,
          vue: `<template><img class="w-[20px] h-[20px]" /></template>`,
          vueOutput: `<template><img class="size-5 " /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-5",
                classNames: "w-[20px], h-[20px]"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-5",
                classNames: "w-[20px], h-[20px]"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          settings: {
            "better-tailwindcss": {
              entryPoint: "styles.css",
              rootFontSize: 16
            }
          }
        }
      ]
    });
  });

  it("should convert to logical properties", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="mr-2 ml-2" />`,
          angularOutput: `<img class="mx-2 " />`,
          html: `<img class="mr-2 ml-2" />`,
          htmlOutput: `<img class="mx-2 " />`,
          jsx: `() => <img class="mr-2 ml-2" />`,
          jsxOutput: `() => <img class="mx-2 " />`,
          svelte: `<img class="mr-2 ml-2" />`,
          svelteOutput: `<img class="mx-2 " />`,
          vue: `<template><img class="mr-2 ml-2" /></template>`,
          vueOutput: `<template><img class="mx-2 " /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "mx-2",
                classNames: "mr-2, ml-2"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "mx-2",
                classNames: "mr-2, ml-2"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            logical: true,
            rootFontSize: 16
          }]
        }
      ]
    });
  });

  it("should still work when unknown classes are passed", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="w-10 h-10 unknown" />`,
          angularOutput: `<img class="size-10  unknown" />`,
          html: `<img class="w-10 h-10 unknown" />`,
          htmlOutput: `<img class="size-10  unknown" />`,
          jsx: `() => <img class="w-10 h-10 unknown" />`,
          jsxOutput: `() => <img class="size-10  unknown" />`,
          svelte: `<img class="w-10 h-10 unknown" />`,
          svelteOutput: `<img class="size-10  unknown" />`,
          vue: `<template><img class="w-10 h-10 unknown" /></template>`,
          vueOutput: `<template><img class="size-10  unknown" /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  // #369
  it("should be possible to ignore classes that match specific patterns", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="-mt-[0.04in] [color:red]/100" />`,
          angularOutput: `<img class="-mt-[0.04in] text-[red]" />`,
          html: `<img class="-mt-[0.04in] [color:red]/100" />`,
          htmlOutput: `<img class="-mt-[0.04in] text-[red]" />`,
          jsx: `() => <img class="-mt-[0.04in] [color:red]/100" />`,
          jsxOutput: `() => <img class="-mt-[0.04in] text-[red]" />`,
          svelte: `<img class="-mt-[0.04in] [color:red]/100" />`,
          svelteOutput: `<img class="-mt-[0.04in] text-[red]" />`,
          vue: `<template><img class="-mt-[0.04in] [color:red]/100" /></template>`,
          vueOutput: `<template><img class="-mt-[0.04in] text-[red]" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "text-[red]",
              className: "[color:red]/100"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            ignore: ["^\\S*\\[.*in\\]$"]
          }]
        }
      ]
    });
  });

  it("should be possible to ignore classes that are used with variants", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="hover:[color:red]/100 md:hover:[color:blue]/100" />`,
          angularOutput: `<img class="hover:[color:red]/100 md:hover:text-[blue]" />`,
          html: `<img class="hover:[color:red]/100 md:hover:[color:blue]/100" />`,
          htmlOutput: `<img class="hover:[color:red]/100 md:hover:text-[blue]" />`,
          jsx: `() => <img class="hover:[color:red]/100 md:hover:[color:blue]/100" />`,
          jsxOutput: `() => <img class="hover:[color:red]/100 md:hover:text-[blue]" />`,
          svelte: `<img class="hover:[color:red]/100 md:hover:[color:blue]/100" />`,
          svelteOutput: `<img class="hover:[color:red]/100 md:hover:text-[blue]" />`,
          vue: `<template><img class="hover:[color:red]/100 md:hover:[color:blue]/100" /></template>`,
          vueOutput: `<template><img class="hover:[color:red]/100 md:hover:text-[blue]" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "md:hover:text-[blue]",
              className: "md:hover:[color:blue]/100"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            ignore: ["^\\[color:red\\]/100$"]
          }]
        }
      ]
    });
  });

  it("should not treat the prefix as a variant when ignoring classes", () => {
    lint(
      enforceCanonicalClasses,
      {
        invalid: [
          {
            angular: `<img class="tw:hover:[color:red]/100 tw:hover:[color:blue]/100" />`,
            angularOutput: `<img class="tw:hover:[color:red]/100 tw:hover:text-[blue]" />`,
            html: `<img class="tw:hover:[color:red]/100 tw:hover:[color:blue]/100" />`,
            htmlOutput: `<img class="tw:hover:[color:red]/100 tw:hover:text-[blue]" />`,
            jsx: `() => <img class="tw:hover:[color:red]/100 tw:hover:[color:blue]/100" />`,
            jsxOutput: `() => <img class="tw:hover:[color:red]/100 tw:hover:text-[blue]" />`,
            svelte: `<img class="tw:hover:[color:red]/100 tw:hover:[color:blue]/100" />`,
            svelteOutput: `<img class="tw:hover:[color:red]/100 tw:hover:text-[blue]" />`,
            vue: `<template><img class="tw:hover:[color:red]/100 tw:hover:[color:blue]/100" /></template>`,
            vueOutput: `<template><img class="tw:hover:[color:red]/100 tw:hover:text-[blue]" /></template>`,

            errors: 1,
            files: {
              "tailwind.css": css`
                @import "tailwindcss" prefix(tw);
              `
            },
            options: [{
              entryPoint: "./tailwind.css",
              ignore: ["^tw:\\[color:red\\]/100$"]
            }]
          }
        ]
      }
    );
  });

  it("should remove classes that are already covered by another class", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="p-2 flex pt-2" />`,
          angularOutput: `<img class="p-2 flex " />`,
          html: `<img class="p-2 flex pt-2" />`,
          htmlOutput: `<img class="p-2 flex " />`,
          jsx: `() => <img class="p-2 flex pt-2" />`,
          jsxOutput: `() => <img class="p-2 flex " />`,
          svelte: `<img class="p-2 flex pt-2" />`,
          svelteOutput: `<img class="p-2 flex " />`,
          vue: `<template><img class="p-2 flex pt-2" /></template>`,
          vueOutput: `<template><img class="p-2 flex " /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.multiple, {
              canonicalClass: "p-2",
              classNames: "p-2, pt-2"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        },
        ...[
          ["p-2 px-2", "p-2 "],
          ["px-2 pl-2", "px-2 "],
          ["p-2 ps-2", "p-2 "],
          ["size-4 h-4", "size-4 "],
          ["truncate overflow-hidden", "truncate "],
          ["inset-0 top-0", "inset-0 "],
          ["rounded-lg rounded-t-lg", "rounded-lg "],
          ["border-2 border-t-2 border-dashed", "border-2  border-dashed"],
          ["md:p-2 md:pt-2", "md:p-2 "],
          ["p-2! pt-2!", "p-2! "],
          ["p-2 pt-2 md:p-4", "p-2  md:p-4"]
        ].map(([classes, output]) => ({
          jsx: `() => <img class="${classes}" />`,
          jsxOutput: `() => <img class="${output}" />`,

          errors: 1,

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{ entryPoint: "styles.css" }] as [{ entryPoint: string; }]
        }))
      ],
      valid: [
        "flex grid",
        "p-2 p-2",
        "p-4 pt-2",
        "p-2 md:pt-2",
        "p-2 pt-2!",
        "p-2 px-4 pl-2",
        "p-2 ps-4 pl-2",
        "pl-2 ps-2",
        "p-[1px_2px] px-[1px_2px]",
        "blur-sm brightness-50",
        "shadow-md ring-1",
        "from-red-500 p-2",
        "mask-t-to-8 mask-l-to-4 mask-l-to-5"
      ].map(classes => ({
        jsx: `() => <img class="${classes}" />`,

        files: {
          "styles.css": css`
            @import "tailwindcss";
          `
        },
        options: [{ entryPoint: "styles.css" }]
      }))
    });
  });

  it("should not remove classes that use a different theme variable with the same value", () => {
    lint(enforceCanonicalClasses, {
      valid: [
        {
          jsx: `() => <img class="p-card pt-page" />`,

          files: {
            "styles.css": css`
              @import "tailwindcss";

              @theme {
                --spacing-card: 1rem;
                --spacing-page: 1rem;
              }
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should not remove covered classes when `collapse` is disabled", () => {
    lint(enforceCanonicalClasses, {
      valid: [
        {
          jsx: `() => <img class="p-2 pt-2 text-5xl leading-none" />`,

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: false,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should not mix logical and physical properties when `logical` is disabled", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          jsx: `() => <img class="p-2 pt-2" />`,
          jsxOutput: `() => <img class="p-2 " />`,

          errors: 1,

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            logical: false
          }]
        }
      ],
      valid: [
        {
          jsx: `() => <img class="p-2 px-2" />`,

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css",
            logical: false
          }]
        }
      ]
    });
  });

  it("should report but not fix covered classes that set a variable", () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="text-5xl leading-none" />`,
          html: `<img class="text-5xl leading-none" />`,
          jsx: `() => <img class="text-5xl leading-none" />`,
          svelte: `<img class="text-5xl leading-none" />`,
          vue: `<template><img class="text-5xl leading-none" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.unnecessary, {
              className: "leading-none",
              coveredBy: "text-5xl"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        },
        {
          jsx: `() => <img class="shadow-none ring-2" />`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.unnecessary, {
              className: "shadow-none",
              coveredBy: "ring-2"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        },
        {
          jsx: `() => <img class="tw:text-5xl tw:leading-none" />`,

          errors: 1,

          files: {
            "styles.css": css`
              @import "tailwindcss" prefix(tw);
            `
          },
          options: [{
            entryPoint: "styles.css"
          }]
        }
      ],
      valid: [
        // `md:text-xl` would use its own line height without `leading-none`
        "text-5xl leading-none md:text-xl",
        "leading-6 md:text-5xl md:leading-none"
      ].map(classes => ({
        jsx: `() => <img class="${classes}" />`,

        files: {
          "styles.css": css`
            @import "tailwindcss";
          `
        },
        options: [{ entryPoint: "styles.css" }]
      }))
    });
  });

  // #304
  it("should not remove unrelated classes when simplifying", { timeout: 30_000 }, () => {
    lint(enforceCanonicalClasses, {
      invalid: [
        {
          angular: `<img class="flex grid aspect-[4/3]" />`,
          angularOutput: `<img class="flex grid aspect-4/3" />`,
          html: "<img class='flex grid aspect-[4/3]' />",
          htmlOutput: "<img class='flex grid aspect-4/3' />",
          jsx: `() => <img className="flex grid aspect-[4/3]" />`,
          jsxOutput: `() => <img className="flex grid aspect-4/3" />`,
          svelte: `<img class="flex grid aspect-[4/3]" />`,
          svelteOutput: `<img class="flex grid aspect-4/3" />`,
          vue: `<template><img class="flex grid aspect-[4/3]" /></template>`,
          vueOutput: `<template><img class="flex grid aspect-4/3" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "aspect-4/3",
              className: "aspect-[4/3]"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        },
        {
          angular: `<img class="flex grid block aspect-[4/3] inline" />`,
          angularOutput: `<img class="flex grid block aspect-4/3 inline" />`,
          html: `<img class="flex grid block aspect-[4/3] inline" />`,
          htmlOutput: `<img class="flex grid block aspect-4/3 inline" />`,
          jsx: `() => <img className="flex grid block aspect-[4/3] inline" />`,
          jsxOutput: `() => <img className="flex grid block aspect-4/3 inline" />`,
          svelte: `<img class="flex grid block aspect-[4/3] inline" />`,
          svelteOutput: `<img class="flex grid block aspect-4/3 inline" />`,
          vue: `<template><img class="flex grid block aspect-[4/3] inline" /></template>`,
          vueOutput: `<template><img class="flex grid block aspect-4/3 inline" /></template>`,

          errors: [{
            message: values(enforceCanonicalClasses.messages!.single, {
              canonicalClass: "aspect-4/3",
              className: "aspect-[4/3]"
            })
          }],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        },
        {
          angular: `<img class="w-10 h-10 flex grid aspect-[4/3] inline" />`,
          angularOutput: `<img class="size-10  flex grid aspect-4/3 inline" />`,
          html: `<img class="w-10 h-10 flex grid aspect-[4/3] inline" />`,
          htmlOutput: `<img class="size-10  flex grid aspect-4/3 inline" />`,
          jsx: `() => <img className="w-10 h-10 flex grid aspect-[4/3] inline" />`,
          jsxOutput: `() => <img className="size-10  flex grid aspect-4/3 inline" />`,
          svelte: `<img class="w-10 h-10 flex grid aspect-[4/3] inline" />`,
          svelteOutput: `<img class="size-10  flex grid aspect-4/3 inline" />`,
          vue: `<template><img class="w-10 h-10 flex grid aspect-[4/3] inline" /></template>`,
          vueOutput: `<template><img class="size-10  flex grid aspect-4/3 inline" /></template>`,

          errors: [
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.multiple, {
                canonicalClass: "size-10",
                classNames: "w-10, h-10"
              })
            },
            {
              message: values(enforceCanonicalClasses.messages!.single, {
                canonicalClass: "aspect-4/3",
                className: "aspect-[4/3]"
              })
            }
          ],

          files: {
            "styles.css": css`
              @import "tailwindcss";
            `
          },
          options: [{
            collapse: true,
            entryPoint: "styles.css"
          }]
        }
      ]
    });
  });

  it("should not lose classes when the fix of another rule touches one of the collapsed classes", async () => {
    using _ = new TestDirectory({
      "styles.css": css`
        @import "tailwindcss";
      `
    }, { reuseDirectory: true });

    const output = await eslint(`() => <img class=" w-10 h-10 flex" />`, [{
      ...TEST_SYNTAXES.jsx,
      plugins: {
        "better-tailwindcss": eslintPluginBetterTailwindcss
      },
      rules: {
        "better-tailwindcss/enforce-canonical-classes": ["warn", { entryPoint: "styles.css" }],
        "better-tailwindcss/no-unnecessary-whitespace": "warn"
      }
    }]);

    expect(output).toBe(`() => <img class="size-10 flex" />`);
  });
});
