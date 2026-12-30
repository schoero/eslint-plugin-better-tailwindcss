import { describe, it } from "vitest";

import { noUnnecessaryWhitespace } from "better-tailwindcss:rules/no-unnecessary-whitespace.js";
import { lint } from "better-tailwindcss:tests/utils/lint.js";
import { dedent } from "better-tailwindcss:tests/utils/template.js";


describe(noUnnecessaryWhitespace.name, () => {

  it("should trim leading and trailing white space in literals", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="  b  a  " />`,
          angularOutput: `<img class="b a" />`,
          html: `<img class="  b  a  " />`,
          htmlOutput: `<img class="b a" />`,
          jsx: `() => <img class="  b  a  " />`,
          jsxOutput: `() => <img class="b a" />`,
          svelte: `<img class="  b  a  " />`,
          svelteOutput: `<img class="b a" />`,
          vue: `<template><img class="  b  a  " /></template>`,
          vueOutput: `<template><img class="b a" /></template>`,

          errors: 3
        }
      ]
    });
  });

  it("should trim unnecessary whitespace in concatenated strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img [class]="'  a  ' + '  b  '" />`,
          angularOutput: `<img [class]="'a ' + ' b'" />`,
          jsx: `() => <img class={"  a  " + "  b  "} />`,
          jsxOutput: `() => <img class={"a " + " b"} />`,
          svelte: `<img class={"  a  " + "  b  "} />`,
          svelteOutput: `<img class={"a " + " b"} />`,
          vue: `<template><img :class="'  a  ' + '  b  '" /></template>`,
          vueOutput: `<template><img :class="'a ' + ' b'" /></template>`,

          errors: 4
        },
        {
          angular: `<img [class]="'  a  ' + '  b  ' + '  c  '" />`,
          angularOutput: `<img [class]="'a ' + ' b ' + ' c'" />`,
          jsx: `() => <img class={"  a  " + "  b  " + "  c  "} />`,
          jsxOutput: `() => <img class={"a " + " b " + " c"} />`,
          svelte: `<img class={"  a  " + "  b  " + "  c  "} />`,
          svelteOutput: `<img class={"a " + " b " + " c"} />`,
          vue: `<template><img :class="'  a  ' + '  b  ' + '  c  '" /></template>`,
          vueOutput: `<template><img :class="'a ' + ' b ' + ' c'" /></template>`,

          errors: 6
        }
      ],
      valid: [
        {
          angular: `<img [class]="'a ' + ' b'" />`,
          jsx: `() => <img class={"a " + " b"} />`,
          svelte: `<img class={"a " + " b"} />`,
          vue: `<template><img :class="'a ' + ' b'" /></template>`
        },
        {
          angular: `<img [class]="'a ' + ' b ' + ' c'" />`,
          jsx: `() => <img class={"a " + " b " + " c"} />`,
          svelte: `<img class={"a " + " b " + " c"} />`,
          vue: `<template><img :class="'a ' + ' b ' + ' c'" /></template>`
        },
        {
          angular: `<img [class]="'a ' + '' + 'b'" />`,
          jsx: `() => <img class={"a " + "" + "b"} />`,
          svelte: `<img class={"a " + "" + "b"} />`,
          vue: `<template><img :class="'a ' + '' + 'b'" /></template>`
        },
        {
          angular: `<img [class]="'a' + '' + ' b'" />`,
          jsx: `() => <img class={"a" + "" + " b"} />`,
          svelte: `<img class={"a" + "" + " b"} />`,
          vue: `<template><img :class="'a' + '' + ' b'" /></template>`
        }
      ]
    });
  });

  it("should keep one whitespace next to a dynamic value in concatenated strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img [class]="'  a  ' + color" />`,
          angularOutput: `<img [class]="'a ' + color" />`,
          jsx: `() => <img class={"  a  " + color} />`,
          jsxOutput: `() => <img class={"a " + color} />`,
          svelte: `<img class={"  a  " + color} />`,
          svelteOutput: `<img class={"a " + color} />`,
          vue: `<template><img :class="'  a  ' + color" /></template>`,
          vueOutput: `<template><img :class="'a ' + color" /></template>`,

          errors: 2
        },
        {
          angular: `<img [class]="color + '  a  '" />`,
          angularOutput: `<img [class]="color + ' a'" />`,
          jsx: `() => <img class={color + "  a  "} />`,
          jsxOutput: `() => <img class={color + " a"} />`,
          svelte: `<img class={color + "  a  "} />`,
          svelteOutput: `<img class={color + " a"} />`,
          vue: `<template><img :class="color + '  a  '" /></template>`,
          vueOutput: `<template><img :class="color + ' a'" /></template>`,

          errors: 2
        },
        {
          angular: `<img [class]="color + '  ' + size" />`,
          angularOutput: `<img [class]="color + ' ' + size" />`,
          jsx: `() => <img class={color + "  " + size} />`,
          jsxOutput: `() => <img class={color + " " + size} />`,
          svelte: `<img class={color + "  " + size} />`,
          svelteOutput: `<img class={color + " " + size} />`,
          vue: `<template><img :class="color + '  ' + size" /></template>`,
          vueOutput: `<template><img :class="color + ' ' + size" /></template>`,

          errors: 1
        },
        {
          angular: `<img [class]="color + (someVar ? '  a  ' : '  b  ')" />`,
          angularOutput: `<img [class]="color + (someVar ? ' a' : ' b')" />`,
          jsx: `() => <img class={color + (someVar ? "  a  " : "  b  ")} />`,
          jsxOutput: `() => <img class={color + (someVar ? " a" : " b")} />`,
          svelte: `<img class={color + (someVar ? "  a  " : "  b  ")} />`,
          svelteOutput: `<img class={color + (someVar ? " a" : " b")} />`,
          vue: `<template><img :class="color + (someVar ? '  a  ' : '  b  ')" /></template>`,
          vueOutput: `<template><img :class="color + (someVar ? ' a' : ' b')" /></template>`,

          errors: 4
        }
      ],
      valid: [
        {
          angular: `<img [class]="'a ' + color" />`,
          jsx: `() => <img class={"a " + color} />`,
          svelte: `<img class={"a " + color} />`,
          vue: `<template><img :class="'a ' + color" /></template>`
        },
        {
          angular: `<img [class]="color + ' a'" />`,
          jsx: `() => <img class={color + " a"} />`,
          svelte: `<img class={color + " a"} />`,
          vue: `<template><img :class="color + ' a'" /></template>`
        },
        {
          angular: `<img [class]="'a ' + color + ' b'" />`,
          jsx: `() => <img class={"a " + color + " b"} />`,
          svelte: `<img class={"a " + color + " b"} />`,
          vue: `<template><img :class="'a ' + color + ' b'" /></template>`
        },
        {
          angular: `<img [class]="color + ' ' + size" />`,
          jsx: `() => <img class={color + " " + size} />`,
          svelte: `<img class={color + " " + size} />`,
          vue: `<template><img :class="color + ' ' + size" /></template>`
        },
        {
          angular: `<img [class]="'a ' + getClass()" />`,
          jsx: `() => <img class={"a " + getClass()} />`,
          svelte: `<img class={"a " + getClass()} />`,
          vue: `<template><img :class="'a ' + getClass()" /></template>`
        },
        {
          angular: `<img [class]="'a ' + (someVar ? color : size)" />`,
          jsx: `() => <img class={"a " + (someVar ? color : size)} />`,
          svelte: `<img class={"a " + (someVar ? color : size)} />`,
          vue: `<template><img :class="'a ' + (someVar ? color : size)" /></template>`
        },
        {
          angular: `<img [class]="color + (someVar && ' a')" />`,
          jsx: `() => <img class={color + (someVar && " a")} />`,
          svelte: `<img class={color + (someVar && " a")} />`,
          vue: `<template><img :class="color + (someVar && ' a')" /></template>`
        }
      ]
    });
  });

  it("should keep one whitespace next to a dynamic value in concatenated template literals", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`  a  ` + color" />',
          angularOutput: '<img [class]="`a ` + color" />',
          jsx: "() => <img class={`  a  ` + color} />",
          jsxOutput: "() => <img class={`a ` + color} />",
          svelte: "<img class={`  a  ` + color} />",
          svelteOutput: "<img class={`a ` + color} />",
          vue: '<template><img :class="`  a  ` + color" /></template>',
          vueOutput: '<template><img :class="`a ` + color" /></template>',

          errors: 2
        },
        {
          angular: '<img [class]="color + `  a  `" />',
          angularOutput: '<img [class]="color + ` a`" />',
          jsx: "() => <img class={color + `  a  `} />",
          jsxOutput: "() => <img class={color + ` a`} />",
          svelte: "<img class={color + `  a  `} />",
          svelteOutput: "<img class={color + ` a`} />",
          vue: '<template><img :class="color + `  a  `" /></template>',
          vueOutput: '<template><img :class="color + ` a`" /></template>',

          errors: 2
        },
        {
          angular: '<img [class]="`${color}  ` + size" />',
          angularOutput: '<img [class]="`${color} ` + size" />',
          jsx: "() => <img class={`${color}  ` + size} />",
          jsxOutput: "() => <img class={`${color} ` + size} />",
          svelte: "<img class={`${color}  ` + size} />",
          svelteOutput: "<img class={`${color} ` + size} />",
          vue: '<template><img :class="`${color}  ` + size" /></template>',
          vueOutput: '<template><img :class="`${color} ` + size" /></template>',

          errors: 1
        },
        {
          angular: '<img [class]="color + `  ${size}`" />',
          angularOutput: '<img [class]="color + ` ${size}`" />',
          jsx: "() => <img class={color + `  ${size}`} />",
          jsxOutput: "() => <img class={color + ` ${size}`} />",
          svelte: "<img class={color + `  ${size}`} />",
          svelteOutput: "<img class={color + ` ${size}`} />",
          vue: '<template><img :class="color + `  ${size}`" /></template>',
          vueOutput: '<template><img :class="color + ` ${size}`" /></template>',

          errors: 1
        }
      ],
      valid: [
        {
          angular: '<img [class]="`a ` + color" />',
          jsx: "() => <img class={`a ` + color} />",
          svelte: "<img class={`a ` + color} />",
          vue: '<template><img :class="`a ` + color" /></template>'
        },
        {
          angular: '<img [class]="color + ` a`" />',
          jsx: "() => <img class={color + ` a`} />",
          svelte: "<img class={color + ` a`} />",
          vue: '<template><img :class="color + ` a`" /></template>'
        },
        {
          angular: '<img [class]="`${color} ` + size" />',
          jsx: "() => <img class={`${color} ` + size} />",
          svelte: "<img class={`${color} ` + size} />",
          vue: '<template><img :class="`${color} ` + size" /></template>'
        },
        {
          angular: '<img [class]="color + ` ${size}`" />',
          jsx: "() => <img class={color + ` ${size}`} />",
          svelte: "<img class={color + ` ${size}`} />",
          vue: '<template><img :class="color + ` ${size}`" /></template>'
        }
      ]
    });
  });

  it("should keep one whitespace between adjacent interpolations", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`${color}${someVar ? `  a  ` : ``}`" />',
          angularOutput: '<img [class]="`${color}${someVar ? ` a` : ``}`" />',
          jsx: "() => <img class={`${color}${someVar ? `  a  ` : ``}`} />",
          jsxOutput: "() => <img class={`${color}${someVar ? ` a` : ``}`} />",
          svelte: "<img class={`${color}${someVar ? `  a  ` : ``}`} />",
          svelteOutput: "<img class={`${color}${someVar ? ` a` : ``}`} />",
          vue: '<template><img :class="`${color}${someVar ? `  a  ` : ``}`" /></template>',
          vueOutput: '<template><img :class="`${color}${someVar ? ` a` : ``}`" /></template>',

          errors: 2
        },
        {
          angular: '<img [class]="`${someVar ? `  a  ` : ``}${color}`" />',
          angularOutput: '<img [class]="`${someVar ? `a ` : ``}${color}`" />',
          jsx: "() => <img class={`${someVar ? `  a  ` : ``}${color}`} />",
          jsxOutput: "() => <img class={`${someVar ? `a ` : ``}${color}`} />",
          svelte: "<img class={`${someVar ? `  a  ` : ``}${color}`} />",
          svelteOutput: "<img class={`${someVar ? `a ` : ``}${color}`} />",
          vue: '<template><img :class="`${someVar ? `  a  ` : ``}${color}`" /></template>',
          vueOutput: '<template><img :class="`${someVar ? `a ` : ``}${color}`" /></template>',

          errors: 2
        }
      ],
      valid: [
        {
          angular: '<img [class]="`${color}${someVar ? ` a` : ``}`" />',
          jsx: "() => <img class={`${color}${someVar ? ` a` : ``}`} />",
          svelte: "<img class={`${color}${someVar ? ` a` : ``}`} />",
          vue: '<template><img :class="`${color}${someVar ? ` a` : ``}`" /></template>'
        },
        {
          angular: '<img [class]="`${someVar ? `a ` : ``}${color}`" />',
          jsx: "() => <img class={`${someVar ? `a ` : ``}${color}`} />",
          svelte: "<img class={`${someVar ? `a ` : ``}${color}`} />",
          vue: '<template><img :class="`${someVar ? `a ` : ``}${color}`" /></template>'
        },
        {
          angular: '<img [class]="`${color}${size}${someVar ? ` a` : ``}`" />',
          jsx: "() => <img class={`${color}${size}${someVar ? ` a` : ``}`} />",
          svelte: "<img class={`${color}${size}${someVar ? ` a` : ``}`} />",
          vue: '<template><img :class="`${color}${size}${someVar ? ` a` : ``}`" /></template>'
        },
        {
          angular: '<img [class]="`${someVar ? `a ` : ``}${otherVar ? `b` : ``}`" />',
          jsx: "() => <img class={`${someVar ? `a ` : ``}${otherVar ? `b` : ``}`} />",
          svelte: "<img class={`${someVar ? `a ` : ``}${otherVar ? `b` : ``}`} />",
          vue: '<template><img :class="`${someVar ? `a ` : ``}${otherVar ? `b` : ``}`" /></template>'
        }
      ]
    });
  });

  it("should trim unnecessary whitespace in conditionally concatenated strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img [class]="'  a  ' + (someVar ? '  b  ' : '  c  ')" />`,
          angularOutput: `<img [class]="'a ' + (someVar ? ' b' : ' c')" />`,
          jsx: `() => <img class={"  a  " + (someVar ? "  b  " : "  c  ")} />`,
          jsxOutput: `() => <img class={"a " + (someVar ? " b" : " c")} />`,
          svelte: `<img class={"  a  " + (someVar ? "  b  " : "  c  ")} />`,
          svelteOutput: `<img class={"a " + (someVar ? " b" : " c")} />`,
          vue: `<template><img :class="'  a  ' + (someVar ? '  b  ' : '  c  ')" /></template>`,
          vueOutput: `<template><img :class="'a ' + (someVar ? ' b' : ' c')" /></template>`,

          errors: 6
        },
        {
          angular: `<img [class]="'  a  ' + (someVar ? '  b  '  + '  c  ' : '  d  ' + '  e  ')" />`,
          angularOutput: `<img [class]="'a ' + (someVar ? ' b '  + ' c' : ' d ' + ' e')" />`,
          jsx: `() => <img class={"  a  " + (someVar ? "  b  "  + "  c  " : "  d  " + "  e  ")} />`,
          jsxOutput: `() => <img class={"a " + (someVar ? " b "  + " c" : " d " + " e")} />`,
          svelte: `<img class={"  a  " + (someVar ? "  b  "  + "  c  " : "  d  " + "  e  ")} />`,
          svelteOutput: `<img class={"a " + (someVar ? " b "  + " c" : " d " + " e")} />`,
          vue: `<template><img :class="'  a  ' + (someVar ? '  b  '  + '  c  ' : '  d  ' + '  e  ')" /></template>`,
          vueOutput: `<template><img :class="'a ' + (someVar ? ' b '  + ' c' : ' d ' + ' e')" /></template>`,

          errors: 10
        },
        {
          angular: `<img [class]="'  a  ' + (someVar ? (otherVar ? '  b  ' : '  c  ') : '  d  ')" />`,
          angularOutput: `<img [class]="'a ' + (someVar ? (otherVar ? ' b' : ' c') : ' d')" />`,
          jsx: `() => <img class={"  a  " + (someVar ? (otherVar ? "  b  " : "  c  ") : "  d  ")} />`,
          jsxOutput: `() => <img class={"a " + (someVar ? (otherVar ? " b" : " c") : " d")} />`,
          svelte: `<img class={"  a  " + (someVar ? (otherVar ? "  b  " : "  c  ") : "  d  ")} />`,
          svelteOutput: `<img class={"a " + (someVar ? (otherVar ? " b" : " c") : " d")} />`,
          vue: `<template><img :class="'  a  ' + (someVar ? (otherVar ? '  b  ' : '  c  ') : '  d  ')" /></template>`,
          vueOutput: `<template><img :class="'a ' + (someVar ? (otherVar ? ' b' : ' c') : ' d')" /></template>`,

          errors: 8
        }
      ],
      valid: [
        {
          angular: `<img [class]="'a ' + (someVar ? 'b' : 'c')" />`,
          jsx: `() => <img class={"a " + (someVar ? "b" : "c")} />`,
          svelte: `<img class={"a " + (someVar ? "b" : "c")} />`,
          vue: `<template><img :class="'a ' + (someVar ? 'b' : 'c')" /></template>`
        }
      ]
    });
  });

  it("should trim unnecessary whitespace in conditionally concatenated template literal strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`  a  ` + (someVar ? `  b  ` : `  c  `)" />',
          angularOutput: '<img [class]="`a ` + (someVar ? ` b` : ` c`)" />',
          jsx: "() => <img class={`  a  ` + (someVar ? `  b  ` : `  c  `)} />",
          jsxOutput: "() => <img class={`a ` + (someVar ? ` b` : ` c`)} />",
          svelte: "<img class={`  a  ` + (someVar ? `  b  ` : `  c  `)} />",
          svelteOutput: "<img class={`a ` + (someVar ? ` b` : ` c`)} />",
          vue: '<template><img :class="`  a  ` + (someVar ? `  b  ` : `  c  `)" /></template>',
          vueOutput: '<template><img :class="`a ` + (someVar ? ` b` : ` c`)" /></template>',

          errors: 6
        },
        {
          angular: '<img [class]="`  a  ` + (someVar ? `  b  `  + `  c  ` : `  d  ` + `  e  `)" />',
          angularOutput: '<img [class]="`a ` + (someVar ? ` b `  + ` c` : ` d ` + ` e`)" />',
          jsx: "() => <img class={`  a  ` + (someVar ? `  b  `  + `  c  ` : `  d  ` + `  e  `)} />",
          jsxOutput: "() => <img class={`a ` + (someVar ? ` b `  + ` c` : ` d ` + ` e`)} />",
          svelte: "<img class={`  a  ` + (someVar ? `  b  `  + `  c  ` : `  d  ` + `  e  `)} />",
          svelteOutput: "<img class={`a ` + (someVar ? ` b `  + ` c` : ` d ` + ` e`)} />",
          vue: '<template><img :class="`  a  ` + (someVar ? `  b  `  + `  c  ` : `  d  ` + `  e  `)" /></template>',
          vueOutput: '<template><img :class="`a ` + (someVar ? ` b `  + ` c` : ` d ` + ` e`)" /></template>',

          errors: 10
        },
        {
          angular: '<img [class]="`  a  ` + (someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `)" />',
          angularOutput: '<img [class]="`a ` + (someVar ? (otherVar ? ` b` : ` c`) : ` d`)" />',
          jsx: "() => <img class={`  a  ` + (someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `)} />",
          jsxOutput: "() => <img class={`a ` + (someVar ? (otherVar ? ` b` : ` c`) : ` d`)} />",
          svelte: "<img class={`  a  ` + (someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `)} />",
          svelteOutput: "<img class={`a ` + (someVar ? (otherVar ? ` b` : ` c`) : ` d`)} />",
          vue: '<template><img :class="`  a  ` + (someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `)" /></template>',
          vueOutput: '<template><img :class="`a ` + (someVar ? (otherVar ? ` b` : ` c`) : ` d`)" /></template>',

          errors: 8
        }
      ],
      valid: [
        {
          angular: '<img [class]="`a ` + (someVar ? `b` : `c`)" />',
          jsx: "() => <img class={`a ` + (someVar ? `b` : `c`)} />",
          svelte: "<img class={`a ` + (someVar ? `b` : `c`)} />",
          vue: '<template><img :class="`a ` + (someVar ? `b` : `c`)" /></template>'
        }
      ]
    });
  });

  it("should trim unnecessary whitespace in conditionally interpolated template literal strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`  a  ${someVar ? `  b  ` : `  c  `}`" />',
          angularOutput: '<img [class]="`a ${someVar ? `b` : `c`}`" />',
          jsx: "() => <img class={`  a  ${someVar ? `  b  ` : `  c  `}`} />",
          jsxOutput: "() => <img class={`a ${someVar ? `b` : `c`}`} />",
          svelte: "<img class={`  a  ${someVar ? `  b  ` : `  c  `}`} />",
          svelteOutput: "<img class={`a ${someVar ? `b` : `c`}`} />",
          vue: '<template><img :class="`  a  ${someVar ? `  b  ` : `  c  `}`" /></template>',
          vueOutput: '<template><img :class="`a ${someVar ? `b` : `c`}`" /></template>',

          errors: 6
        },
        {
          angular: '<img [class]="`  a  ${someVar ? `  b  ${`  c  `}` : `  d  ${`  e  `}`}`" />',
          angularOutput: '<img [class]="`a ${someVar ? `b ${`c`}` : `d ${`e`}`}`" />',
          jsx: "() => <img class={`  a  ${someVar ? `  b  ${`  c  `}` : `  d  ${`  e  `}`}`} />",
          jsxOutput: "() => <img class={`a ${someVar ? `b ${`c`}` : `d ${`e`}`}`} />",
          svelte: "<img class={`  a  ${someVar ? `  b  ${`  c  `}` : `  d  ${`  e  `}`}`} />",
          svelteOutput: "<img class={`a ${someVar ? `b ${`c`}` : `d ${`e`}`}`} />",
          vue: '<template><img :class="`  a  ${someVar ? `  b  ${`  c  `}` : `  d  ${`  e  `}`}`" /></template>',
          vueOutput: '<template><img :class="`a ${someVar ? `b ${`c`}` : `d ${`e`}`}`" /></template>',

          errors: 10
        },
        {
          angular: '<img [class]="`  a  ${someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `}`" />',
          angularOutput: '<img [class]="`a ${someVar ? (otherVar ? `b` : `c`) : `d`}`" />',
          jsx: "() => <img class={`  a  ${someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `}`} />",
          jsxOutput: "() => <img class={`a ${someVar ? (otherVar ? `b` : `c`) : `d`}`} />",
          svelte: "<img class={`  a  ${someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `}`} />",
          svelteOutput: "<img class={`a ${someVar ? (otherVar ? `b` : `c`) : `d`}`} />",
          vue: '<template><img :class="`  a  ${someVar ? (otherVar ? `  b  ` : `  c  `) : `  d  `}`" /></template>',
          vueOutput: '<template><img :class="`a ${someVar ? (otherVar ? `b` : `c`) : `d`}`" /></template>',

          errors: 8
        }
      ],
      valid: [
        {
          angular: '<img [class]="`a ${someVar ? `b` : `c`}`" />',
          jsx: "() => <img class={`a ${someVar ? `b` : `c`}`} />",
          svelte: "<img class={`a ${someVar ? `b` : `c`}`} />",
          vue: '<template><img :class="`a ${someVar ? `b` : `c`}`" /></template>'
        }
      ]
    });
  });

  it("should remove whitespace in empty strings", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="  " />`,
          angularOutput: `<img class="" />`,
          html: `<img class="  " />`,
          htmlOutput: `<img class="" />`,
          jsx: `() => <img class="  " />`,
          jsxOutput: `() => <img class="" />`,
          svelte: `<img class="  " />`,
          svelteOutput: `<img class="" />`,
          vue: `<template><img class="  " /></template>`,
          vueOutput: `<template><img class="" /></template>`,

          errors: 1
        }
      ]
    });
  });

  it("should trim whitespace in a template whose only content is a conditional interpolation", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`${someVar ? `  a  ` : `  b  `}`" />',
          angularOutput: '<img [class]="`${someVar ? `a` : `b`}`" />',
          jsx: "() => <img class={`${someVar ? `  a  ` : `  b  `}`} />",
          jsxOutput: "() => <img class={`${someVar ? `a` : `b`}`} />",
          svelte: "<img class={`${someVar ? `  a  ` : `  b  `}`} />",
          svelteOutput: "<img class={`${someVar ? `a` : `b`}`} />",
          vue: '<template><img :class="`${someVar ? `  a  ` : `  b  `}`" /></template>',
          vueOutput: '<template><img :class="`${someVar ? `a` : `b`}`" /></template>',

          errors: 4
        }
      ]
    });
  });

  it("should keep one left whitespace in a concatenated template whose only content is a conditional interpolation", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`a${someVar ? `  b  ` : `  c  `}`" />',
          angularOutput: '<img [class]="`a${someVar ? ` b` : ` c`}`" />',
          jsx: "() => <img class={`a${someVar ? `  b  ` : `  c  `}`} />",
          jsxOutput: "() => <img class={`a${someVar ? ` b` : ` c`}`} />",
          svelte: "<img class={`a${someVar ? `  b  ` : `  c  `}`} />",
          svelteOutput: "<img class={`a${someVar ? ` b` : ` c`}`} />",
          vue: '<template><img :class="`a${someVar ? `  b  ` : `  c  `}`" /></template>',
          vueOutput: '<template><img :class="`a${someVar ? ` b` : ` c`}`" /></template>',

          errors: 4
        }
      ]
    });
  });

  it("should keep one right whitespace in a concatenated template whose only content is a conditional interpolation", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: '<img [class]="`${someVar ? `  a  ` : `  b  `}c`" />',
          angularOutput: '<img [class]="`${someVar ? `a ` : `b `}c`" />',
          jsx: "() => <img class={`${someVar ? `  a  ` : `  b  `}c`} />",
          jsxOutput: "() => <img class={`${someVar ? `a ` : `b `}c`} />",
          svelte: "<img class={`${someVar ? `  a  ` : `  b  `}c`} />",
          svelteOutput: "<img class={`${someVar ? `a ` : `b `}c`} />",
          vue: '<template><img :class="`${someVar ? `  a  ` : `  b  `}c`" /></template>',
          vueOutput: '<template><img :class="`${someVar ? `a ` : `b `}c`" /></template>',

          errors: 4
        }
      ]
    });
  });

  it("should keep one left and right whitespace in a concatenated template whose only content is a conditional interpolation", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: "<img [class]='`a${someVar ? \"  b  \" : \"  c  \"}d`' />",
          angularOutput: "<img [class]='`a${someVar ? \" b \" : \" c \"}d`' />",
          jsx: "() => <img class={`a${someVar ? \"  b  \" : \"  c  \"}d`} />",
          jsxOutput: "() => <img class={`a${someVar ? \" b \" : \" c \"}d`} />",
          svelte: "<img class={`a${someVar ? \"  b  \" : \"  c  \"}d`} />",
          svelteOutput: "<img class={`a${someVar ? \" b \" : \" c \"}d`} />",
          vue: "<template><img :class='`a${someVar ? \"  b  \" : \"  c  \"}d`' /></template>",
          vueOutput: "<template><img :class='`a${someVar ? \" b \" : \" c \"}d`' /></template>",

          errors: 4
        }
      ]
    });
  });

  it("should not report on empty strings", () => {
    lint(noUnnecessaryWhitespace, {
      valid: [
        {
          angular: `<img class="" />`,
          html: `<img class="" />`,
          jsx: `() => <img class="" />`,
          svelte: `<img class="" />`,
          vue: `<template><img class="" /></template>`
        }
      ]
    });
  });

  it("should collapse empty multiline strings", () => {
    const dirtyEmptyMultilineString = `

    `;
    const cleanEmptyMultilineString = "";

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="${dirtyEmptyMultilineString}" />`,
          angularOutput: `<img class="${cleanEmptyMultilineString}" />`,
          html: `<img class="${dirtyEmptyMultilineString}" />`,
          htmlOutput: `<img class="${cleanEmptyMultilineString}" />`,
          jsx: `() => <img class="${dirtyEmptyMultilineString}" />`,
          jsxOutput: `() => <img class="${cleanEmptyMultilineString}" />`,
          svelte: `<img class="${dirtyEmptyMultilineString}" />`,
          svelteOutput: `<img class="${cleanEmptyMultilineString}" />`,
          vue: `<template><img class="${dirtyEmptyMultilineString}" /></template>`,
          vueOutput: `<template><img class="${cleanEmptyMultilineString}" /></template>`,

          errors: 1
        }
      ]
    });
  });

  it("should keep the quotes as they are", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="  b  a  " />`,
          angularOutput: `<img class="b a" />`,
          html: `<img class="  b  a  " />`,
          htmlOutput: `<img class="b a" />`,
          jsx: `() => <img class="  b  a  " />`,
          jsxOutput: `() => <img class="b a" />`,
          svelte: `<img class="  b  a  " />`,
          svelteOutput: `<img class="b a" />`,
          vue: `<template><img class="  b  a  " /></template>`,
          vueOutput: `<template><img class="b a" /></template>`,

          errors: 3
        },
        {
          angular: `<img class='  b  a  ' />`,
          angularOutput: `<img class='b a' />`,
          html: `<img class='  b  a  ' />`,
          htmlOutput: `<img class='b a' />`,
          jsx: `() => <img class='  b  a  ' />`,
          jsxOutput: `() => <img class='b a' />`,
          svelte: `<img class='  b  a  ' />`,
          svelteOutput: `<img class='b a' />`,
          vue: `<template><img class='  b  a  ' /></template>`,
          vueOutput: `<template><img class='b a' /></template>`,

          errors: 3
        },
        {
          jsx: `() => <img class={\`  b  a  \`} />`,
          jsxOutput: `() => <img class={\`b a\`} />`,
          svelte: `<img class={\`  b  a  \`} />`,
          svelteOutput: `<img class={\`b a\`} />`,

          errors: 3
        },
        {
          jsx: `() => <img class={"  b  a  "} />`,
          jsxOutput: `() => <img class={"b a"} />`,
          svelte: `<img class={"  b  a  "} />`,
          svelteOutput: `<img class={"b a"} />`,

          errors: 3
        },
        {
          jsx: `() => <img class={'  b  a  '} />`,
          jsxOutput: `() => <img class={'b a'} />`,
          svelte: `<img class={'  b  a  '} />`,
          svelteOutput: `<img class={'b a'} />`,

          errors: 3
        }
      ]
    });
  });

  it("should keep one whitespace around template elements", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`  b  a  \${"  c  "}  d  \`} />`,
          jsxOutput: `() => <img class={\`b a \${"c"} d\`} />`,
          svelte: `<img class={\`  b  a  \${"  c  "}  d  \`} />`,
          svelteOutput: `<img class={\`b a \${"c"} d\`} />`,

          errors: 7
        }
      ]
    });
  });

  it("should keep no whitespace at the end of the line in multiline strings", () => {

    const dirty = dedent`
      a      
      b  
      c    
    `;

    const clean = dedent`
      a
      b
      c
    `;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="${dirty}" />`,
          angularOutput: `<img class="${clean}" />`,
          html: `<img class="${dirty}" />`,
          htmlOutput: `<img class="${clean}" />`,
          jsx: `() => <img class={\`${dirty}\`} />`,
          jsxOutput: `() => <img class={\`${clean}\`} />`,
          svelte: `<img class={\`${dirty}\`} />`,
          svelteOutput: `<img class={\`${clean}\`} />`,
          vue: `<template><img class="${dirty}" /></template>`,
          vueOutput: `<template><img class="${clean}" /></template>`,

          errors: 3
        }
      ]
    });

  });

  it("should remove unnecessary whitespace inside and around multiline template literal elements", () => {

    const dirtyExpression = "${true ? '  true  ' : '  false  '}";
    const cleanExpression = "${true ? 'true' : 'false'}";

    const dirtyExpressionAtStart = dedent`
      ${dirtyExpression}  
      a  
    `;
    const cleanExpressionAtStart = dedent`
      ${cleanExpression}
      a
    `;

    const dirtyExpressionBetween = dedent`
      a  
      ${dirtyExpression}  
      b  
    `;
    const cleanExpressionBetween = dedent`
      a
      ${cleanExpression}
      b
    `;

    const dirtyExpressionAtEnd = dedent`
      a  
      ${dirtyExpression}  
    `;
    const cleanExpressionAtEnd = dedent`
      a
      ${cleanExpression}
    `;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionAtStart}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionAtStart}\`} />`,
          svelte: `<img class={\`${dirtyExpressionAtStart}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionAtStart}\`} />`,

          errors: 6
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionBetween}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionBetween}\`} />`,
          svelte: `<img class={\`${dirtyExpressionBetween}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionBetween}\`} />`,

          errors: 7
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionAtEnd}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionAtEnd}\`} />`,
          svelte: `<img class={\`${dirtyExpressionAtEnd}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionAtEnd}\`} />`,

          errors: 6
        }
      ]
    });

  });

  it("should remove unnecessary whitespace inside and around single line template literal elements", () => {

    const dirtyExpression = "${true ? ' true ' : ' false '}";
    const cleanExpression = "${true ? 'true' : 'false'}";

    const dirtyExpressionAtStartAtStart = `  ${dirtyExpression}  a  `;
    const cleanExpressionAtStart = `${cleanExpression} a`;

    const dirtyExpressionBetween = `  a  ${dirtyExpression}  b  `;
    const cleanExpressionBetween = `a ${cleanExpression} b`;

    const dirtyExpressionAtEnd = `  a  ${dirtyExpression}  `;
    const cleanExpressionAtEnd = `a ${cleanExpression}`;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionAtStartAtStart}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionAtStart}\`} />`,
          svelte: `<img class={\`${dirtyExpressionAtStartAtStart}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionAtStart}\`} />`,

          errors: 7
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionBetween}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionBetween}\`} />`,
          svelte: `<img class={\`${dirtyExpressionBetween}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionBetween}\`} />`,

          errors: 8
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyExpressionAtEnd}\`} />`,
          jsxOutput: `() => <img class={\`${cleanExpressionAtEnd}\`} />`,
          svelte: `<img class={\`${dirtyExpressionAtEnd}\`} />`,
          svelteOutput: `<img class={\`${cleanExpressionAtEnd}\`} />`,

          errors: 7
        }
      ]
    });

  });

  it("should not create a whitespace around sticky template literal elements", () => {

    const dirtyExpression = "${true ? ' true ' : ' false '}";
    const cleanExpressionAtStart = "${true ? 'true ' : 'false '}";
    const cleanExpressionBetween = "${true ? ' true ' : ' false '}";
    const cleanExpressionAtEnd = "${true ? ' true' : ' false'}";

    const dirtyStickyExpressionAtStart = `  ${dirtyExpression}a  b  `;
    const cleanStickyExpressionAtStart = `${cleanExpressionAtStart}a b`;

    const dirtyStickyExpressionBetween = `  a  b${dirtyExpression}c  d  `;
    const cleanStickyExpressionBetween = `a b${cleanExpressionBetween}c d`;

    const dirtyStickyExpressionAtEnd = `  a${dirtyExpression}  `;
    const cleanStickyExpressionAtEnd = `a${cleanExpressionAtEnd}`;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyStickyExpressionAtStart}\`} />`,
          jsxOutput: `() => <img class={\`${cleanStickyExpressionAtStart}\`} />`,
          svelte: `<img class={\`${dirtyStickyExpressionAtStart}\`} />`,
          svelteOutput: `<img class={\`${cleanStickyExpressionAtStart}\`} />`,

          errors: 5
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyStickyExpressionBetween}\`} />`,
          jsxOutput: `() => <img class={\`${cleanStickyExpressionBetween}\`} />`,
          svelte: `<img class={\`${dirtyStickyExpressionBetween}\`} />`,
          svelteOutput: `<img class={\`${cleanStickyExpressionBetween}\`} />`,

          errors: 4
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyStickyExpressionAtEnd}\`} />`,
          jsxOutput: `() => <img class={\`${cleanStickyExpressionAtEnd}\`} />`,
          svelte: `<img class={\`${dirtyStickyExpressionAtEnd}\`} />`,
          svelteOutput: `<img class={\`${cleanStickyExpressionAtEnd}\`} />`,

          errors: 4
        }
      ]
    });

  });

  it("should remove newlines whenever possible", () => {
    const uncleanedMultilineString = `
      d  c
      b  a
    `;

    const cleanedMultilineString = `
      d c
      b a
    `;

    const cleanedSinglelineString = "d c b a";

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img class="${uncleanedMultilineString}" />`,
          angularOutput: `<img class="${cleanedMultilineString}" />`,
          html: `<img class="${uncleanedMultilineString}" />`,
          htmlOutput: `<img class="${cleanedMultilineString}" />`,
          svelte: `<img class="${uncleanedMultilineString}" />`,
          svelteOutput: `<img class="${cleanedMultilineString}" />`,
          vue: `<template><img class="${uncleanedMultilineString}" /></template>`,
          vueOutput: `<template><img class="${cleanedMultilineString}" /></template>`,

          errors: 2
        },
        {
          angular: `<img class='${uncleanedMultilineString}' />`,
          angularOutput: `<img class='${cleanedMultilineString}' />`,
          html: `<img class='${uncleanedMultilineString}' />`,
          htmlOutput: `<img class='${cleanedMultilineString}' />`,
          svelte: `<img class='${uncleanedMultilineString}' />`,
          svelteOutput: `<img class='${cleanedMultilineString}' />`,
          vue: `<template><img class='${uncleanedMultilineString}' /></template>`,
          vueOutput: `<template><img class='${cleanedMultilineString}' /></template>`,

          errors: 2
        },
        {
          jsx: `() => <img class={\`${uncleanedMultilineString}\`} />`,
          jsxOutput: `() => <img class={\`${cleanedMultilineString}\`} />`,
          svelte: `<img class={\`${uncleanedMultilineString}\`} />`,
          svelteOutput: `<img class={\`${cleanedMultilineString}\`} />`,

          errors: 2
        },
        {
          angular: `<img class='${uncleanedMultilineString}' />`,
          angularOutput: `<img class='${cleanedSinglelineString}' />`,
          html: `<img class='${uncleanedMultilineString}' />`,
          htmlOutput: `<img class='${cleanedSinglelineString}' />`,
          jsx: `() => <img class={\`${uncleanedMultilineString}\`} />`,
          jsxOutput: `() => <img class={\`${cleanedSinglelineString}\`} />`,
          svelte: `<img class={\`${uncleanedMultilineString}\`} />`,
          svelteOutput: `<img class={\`${cleanedSinglelineString}\`} />`,
          vue: `<template><img class='${uncleanedMultilineString}' /></template>`,
          vueOutput: `<template><img class='${cleanedSinglelineString}' /></template>`,

          errors: 5,
          options: [{ allowMultiline: false }]
        }
      ],
      valid: [
        {
          angular: `<img class="${cleanedMultilineString}" />`,
          html: `<img class="${cleanedMultilineString}" />`,
          jsx: `() => <img class={\`${cleanedMultilineString}\`} />`,
          svelte: `<img class="${cleanedMultilineString}" />`,
          vue: `<template><img class="${cleanedMultilineString}" /></template>`
        },
        {
          angular: `<img class="${cleanedSinglelineString}" />`,
          html: `<img class="${cleanedSinglelineString}" />`,
          jsx: `() => <img class="${cleanedSinglelineString}" />`,
          svelte: `<img class="${cleanedSinglelineString}" />`,
          vue: `<template><img class="${cleanedSinglelineString}" /></template>`
        }
      ]
    });
  });

  it("should remove unnecessary whitespace in defined call signature arguments", () => {

    const dirtyDefined = "defined('  f  e  ');";
    const cleanDefined = "defined('f e');";
    const dirtyUndefined = "notDefined(\"  f  e  \");";

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: dirtyDefined,
          jsxOutput: cleanDefined,
          svelte: `<script>${dirtyDefined}</script>`,
          svelteOutput: `<script>${cleanDefined}</script>`,
          vue: `<script>${dirtyDefined}</script>`,
          vueOutput: `<script>${cleanDefined}</script>`,

          errors: 3,
          options: [{ callees: ["defined"] }]
        }
      ],
      valid: [
        {
          jsx: dirtyUndefined,
          svelte: `<script>${dirtyUndefined}</script>`,
          vue: `<script>${dirtyUndefined}</script>`,

          options: [{ callees: ["defined"] }]
        }
      ]
    });

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: dirtyDefined,
          jsxOutput: cleanDefined,
          svelte: `<script>${dirtyDefined}</script>`,
          svelteOutput: `<script>${cleanDefined}</script>`,
          vue: `<script>${dirtyDefined}</script>`,
          vueOutput: `<script>${cleanDefined}</script>`,

          errors: 3,
          options: [{ callees: ["defined"] }]
        }
      ],
      valid: [
        {
          jsx: dirtyUndefined,
          svelte: `<script>${dirtyUndefined}</script>`,
          vue: `<script>${dirtyUndefined}</script>`,

          options: [{ callees: ["defined"] }]
        }
      ]
    });

  });

  it("should also work in defined call signature arguments in template literals", () => {

    const dirtyDefined = "${defined('  f  e  ')}";
    const cleanDefined = "${defined('f e')}";
    const dirtyUndefined = "${notDefined('  f  e  ')}";

    const dirtyDefinedMultiline = `
      b a
      d c ${dirtyDefined} h g
      j i
    `;

    const cleanDefinedMultiline = `
      b a
      d c ${cleanDefined} h g
      j i
    `;

    const dirtyUndefinedMultiline = `
      b a
      d c ${dirtyUndefined} h g
      j i
    `;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: `() => <img class={\`${dirtyDefinedMultiline}\`} />`,
          jsxOutput: `() => <img class={\`${cleanDefinedMultiline}\`} />`,
          svelte: `<img class={\`${dirtyDefinedMultiline}\`} />`,
          svelteOutput: `<img class={\`${cleanDefinedMultiline}\`} />`,

          errors: 3,
          options: [{ callees: ["defined"] }]
        }
      ],
      valid: [
        {
          jsx: `() => <img class={\`${dirtyUndefinedMultiline}\`} />`,
          svelte: `<img class={\`${dirtyUndefinedMultiline}\`} />`
        }
      ]
    });

  });

  it("should remove unnecessary whitespace in string literals in defined variable declarations", () => {

    const dirtyDefined = "const defined = \"  b  a  \";";
    const cleanDefined = "const defined = \"b a\";";
    const dirtyUndefined = "const notDefined = \"  b  a  \";";

    const dirtyMultiline = `const defined = \`
      b  a
      d  c
    \`;`;

    const cleanMultiline = `const defined = \`
      b a
      d c
    \`;`;

    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          jsx: dirtyDefined,
          jsxOutput: cleanDefined,
          svelte: `<script>${dirtyDefined}</script>`,
          svelteOutput: `<script>${cleanDefined}</script>`,
          vue: `<script>${dirtyDefined}</script>`,
          vueOutput: `<script>${cleanDefined}</script>`,

          errors: 3,
          options: [{ variables: ["defined"] }]
        },
        {
          jsx: dirtyMultiline,
          jsxOutput: cleanMultiline,
          svelte: `<script>${dirtyMultiline}</script>`,
          svelteOutput: `<script>${cleanMultiline}</script>`,
          vue: `<script>${dirtyMultiline}</script>`,
          vueOutput: `<script>${cleanMultiline}</script>`,

          errors: 2,
          options: [{ variables: ["defined"] }]
        }
      ],
      valid: [
        {
          jsx: dirtyUndefined,
          svelte: `<script>${dirtyUndefined}</script>`,
          vue: `<script>${dirtyUndefined}</script>`
        }
      ]
    });

  });

  it("should remove unnecessary whitespace in string literals in defined tagged template literals", () => {
    lint(
      noUnnecessaryWhitespace,

      {
        invalid: [
          {
            jsx: "defined`  b   a  `",
            jsxOutput: "defined`b a`",
            svelte: "<script>defined`  b   a  `</script>",
            svelteOutput: "<script>defined`b a`</script>",
            vue: "defined`  b   a  `",
            vueOutput: "defined`b a`",

            errors: 3,
            options: [{ tags: ["defined"] }]
          }
        ],
        valid: [
          {
            jsx: "notDefined`  b   a  `",
            svelte: "<script>notDefined`  b   a  `</script>",
            vue: "notDefined`  b   a  `",

            options: [{ tags: ["defined"] }]
          }
        ]
      }
    );
  });

  // #144
  it("should not remove the whitespace between two template literals", () => {
    lint(noUnnecessaryWhitespace, {
      valid: [
        {
          angular: "<img class=\"{{`${'a'} ${'b'}`}}\" />",
          jsx: "() => <img class={`${'a'} ${'b'}`} />",
          svelte: "<img class={`${'a'} ${'b'}`} />",
          vue: "<template><img :class=\"`${'a'} ${'b'}`\" /></template>"
        },
        {
          angular: "<img class=\"{{`a ${'b'} ${'c'} d`}}\" />",
          jsx: "() => <img class={`a ${'b'} ${'c'} d`} />",
          svelte: "<img class={`a ${'b'} ${'c'} d`} />",
          vue: "<template><img class=\"`a ${'b'} ${'c'} d`\" /></template>"
        },
        {
          angular: "<img class=\"{{`a ${'b'} c ${'d'} e`}}\" />",
          jsx: "() => <img class={`a ${'b'} c ${'d'} e`} />",
          svelte: "<img class={`a ${'b'} c ${'d'} e`} />",
          vue: "<template><img class=\"`a ${'b'} c ${'d'} e`\" /></template>"
        }
      ]
    });
  });

});
