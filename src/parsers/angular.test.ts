import { describe, it } from "vitest";

import { enforceConsistentClassOrder } from "better-tailwindcss:rules/enforce-consistent-class-order.js";
import { noRestrictedClasses } from "better-tailwindcss:rules/no-restricted-classes.js";
import { noUnknownClasses } from "better-tailwindcss:rules/no-unknown-classes.js";
import { noUnnecessaryWhitespace } from "better-tailwindcss:rules/no-unnecessary-whitespace.js";
import { lint } from "better-tailwindcss:tests/utils/lint.js";
import { dedent } from "better-tailwindcss:tests/utils/template.js";
import { MatcherType } from "better-tailwindcss:types/rule.js";


describe("angular", () => {

  describe("defaults", () => {
    it("should support normal classes", () => {
      lint(enforceConsistentClassOrder, {
        invalid: [
          {
            angular: `<img class="b a" />`,
            angularOutput: `<img class="a b" />`,

            errors: 1,
            options: [{ order: "asc" }]
          },
          {
            angular: `<img [class]="'b a'" />`,
            angularOutput: `<img [class]="'a b'" />`,

            errors: 1,
            options: [{ order: "asc" }]
          },
          {
            angular: `<img [ngClass]="'b a'" />`,
            angularOutput: `<img [ngClass]="'a b'" />`,

            errors: 1,
            options: [{ order: "asc" }]
          }
        ]
      });
    });

    it("should support array binding in [class] and [ngClass]", () => {
      lint(enforceConsistentClassOrder, {
        invalid: [
          {
            angular: `<img [class]="['b a', 'd c']" />`,
            angularOutput: `<img [class]="['a b', 'c d']" />`,

            errors: 2,
            options: [{ order: "asc" }]
          },
          {
            angular: `<img [ngClass]="['b a', 'd c']" />`,
            angularOutput: `<img [ngClass]="['a b', 'c d']" />`,

            errors: 2,
            options: [{ order: "asc" }]
          }
        ]
      });
    });

    it("should support expressions in literal arrays", () => {
      lint(enforceConsistentClassOrder, {
        invalid: [
          {
            angular: `<img [class]="['b a', expression ? 'd c' : 'f e']" />`,
            angularOutput: `<img [class]="['a b', expression ? 'c d' : 'e f']" />`,

            errors: 3,
            options: [{ order: "asc" }]
          },
          {
            angular: `<img [ngClass]="['b a', expression ? 'd c' : 'f e']" />`,
            angularOutput: `<img [ngClass]="['a b', expression ? 'c d' : 'e f']" />`,

            errors: 3,
            options: [{ order: "asc" }]
          }
        ]
      });
    });

    it("should support object keys in [class] and [ngClass]", () => {
      lint(enforceConsistentClassOrder, {
        invalid: [
          {
            angular: `<img [class]="{ 'b a': true, 'd c': false }" />`,
            angularOutput: `<img [class]="{ 'a b': true, 'c d': false }" />`,

            errors: 2,
            options: [{ order: "asc" }]
          },
          {
            angular: `<img [ngClass]="{ 'b a': true, 'd c': false }" />`,
            angularOutput: `<img [ngClass]="{ 'a b': true, 'c d': false }" />`,

            errors: 2,
            options: [{ order: "asc" }]
          }
        ]
      });
    });
  });

  describe("names", () => {
    it("should match attribute names via names regex", () => {
      lint(enforceConsistentClassOrder, {
        invalid: [
          {
            angular: `<img customAttribute="b a" />`,
            angularOutput: `<img customAttribute="a b" />`,

            errors: 1,
            options: [{ attributes: [".*Attribute"], order: "asc" }]
          },
          {
            angular: `<img class="b a" />`,
            angularOutput: `<img class="a b" />`,

            errors: 1,
            options: [{ attributes: ["class"], order: "asc" }]
          },
          {
            angular: `<img [class]="'b a'" />`,
            angularOutput: `<img [class]="'a b'" />`,

            errors: 1,
            options: [{ attributes: ["\\[class\\]"], order: "asc" }]
          },
          {
            angular: `<img [ngClass]="'b a'" />`,
            angularOutput: `<img [ngClass]="'a b'" />`,

            errors: 1,
            options: [{ attributes: ["\\[ngClass\\]"], order: "asc" }]
          }
        ]
      });
    });
  });

  describe("matchers", () => {

    describe("string", () => {
      it("should match attribute names via matchers", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img class="b a" />`,
              angularOutput: `<img class="a b" />`,

              errors: 1,
              options: [{ attributes: [["class", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [class]="'b a'" />`,
              angularOutput: `<img [class]="'a b'" />`,

              errors: 1,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [ngClass]="'b a'" />`,
              angularOutput: `<img [ngClass]="'a b'" />`,

              errors: 1,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });
    });

    describe("object keys", () => {
      it("should match object keys", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="{ 'b a': true, 'd c': false }" />`,
              angularOutput: `<img [class]="{ 'a b': true, 'c d': false }" />`,

              errors: 2,
              options: [{
                attributes: [
                  [
                    "\\[class\\]", [
                      {
                        match: MatcherType.ObjectKey
                      }
                    ]
                  ]
                ],
                order: "asc"
              }]
            },
            {
              angular: `<img [ngClass]="{ 'b a': true, 'd c': false }" />`,
              angularOutput: `<img [ngClass]="{ 'a b': true, 'c d': false }" />`,

              errors: 2,
              options: [{
                attributes: [
                  [
                    "\\[ngClass\\]", [
                      {
                        match: MatcherType.ObjectKey
                      }
                    ]
                  ]
                ],
                order: "asc"
              }]
            }
          ]
        });
      });

      it("should still match the object key when there is a value with the same content", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="{ 'b a': 'd c', 'd c': 'b a' }" />`,
              angularOutput: `<img [class]="{ 'a b': 'd c', 'c d': 'b a' }" />`,

              errors: 2,
              options: [{
                attributes: [
                  [
                    "\\[class\\]", [
                      {
                        match: MatcherType.ObjectKey
                      }
                    ]
                  ]
                ],
                order: "asc"
              }]
            },
            {
              angular: `<img [ngClass]="{ 'b a': 'd c', 'd c': 'b a' }" />`,
              angularOutput: `<img [ngClass]="{ 'a b': 'd c', 'c d': 'b a' }" />`,

              errors: 2,
              options: [{
                attributes: [
                  [
                    "\\[ngClass\\]", [
                      {
                        match: MatcherType.ObjectKey
                      }
                    ]
                  ]
                ],
                order: "asc"
              }]
            }
          ]
        });
      });

      it("should not lint literals in binary comparisons", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="{'b a': 'd c' === 'f e'}" />`,
              angularOutput: `<img [class]="{'a b': 'd c' === 'f e'}" />`,

              errors: 1,
              options: [{ order: "asc" }]
            }
          ]
        });
      });
    });

    describe("object values", () => {
      // this is not used by angular, but matchers should still be able to handle it
      it("should support object values", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [ngClass]="{ '0': 'b a', '1': 'd c' }" />`,
              angularOutput: `<img [ngClass]="{ '0': 'a b', '1': 'c d' }" />`,

              errors: 2,
              options: [{
                attributes: [["\\[ngClass\\]", [
                  {
                    match: MatcherType.ObjectValue
                  }
                ]]],
                order: "asc"
              }]
            }
          ]
        });
      });
    });

    describe("arrays", () => {
      it("should support arrays", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="['b a', 'd c']" />`,
              angularOutput: `<img [class]="['a b', 'c d']" />`,

              errors: 2,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [ngClass]="['b a', 'd c']" />`,
              angularOutput: `<img [ngClass]="['a b', 'c d']" />`,

              errors: 2,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });

      it("should support expressions in arrays", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="['b a', expression ? 'd c' : 'f e']" />`,
              angularOutput: `<img [class]="['a b', expression ? 'c d' : 'e f']" />`,

              errors: 3,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [ngClass]="['b a', expression ? 'd c' : 'f e']" />`,
              angularOutput: `<img [ngClass]="['a b', expression ? 'c d' : 'e f']" />`,

              errors: 3,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });
    });

    describe("expressions", () => {
      it("should lint classes returned from expressions", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img class="{{ true === 'b a' ? 'b a' : 'd c' }}" />`,
              angularOutput: `<img class="{{ true === 'b a' ? 'a b' : 'c d' }}" />`,

              errors: 2,
              options: [{ attributes: [["class", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [class]="true === 'b a' ? 'b a' : 'd c'" />`,
              angularOutput: `<img [class]="true === 'b a' ? 'a b' : 'c d'" />`,

              errors: 2,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: `<img [ngClass]="true === 'b a' ? 'b a' : 'd c'" />`,
              angularOutput: `<img [ngClass]="true === 'b a' ? 'a b' : 'c d'" />`,

              errors: 2,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });
    });

    describe("template literals", () => {
      it("should support template literals in interpolated class", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            // 1st pass of multi pass fix
            {
              angular: "<img class=\"{{`b a ${true && 'd c'} f e`}}\" />",
              angularOutput: "<img class=\"{{`a b ${true && 'c d'} f e`}}\" />",

              errors: 3,
              options: [{ order: "asc" }]
            },

            // 2nd pass of multi pass fix
            {
              angular: "<img class=\"{{`a b ${true && 'c d'} f e`}}\" />",
              angularOutput: "<img class=\"{{`a b ${true && 'c d'} e f`}}\" />",

              errors: 1,
              options: [{ order: "asc" }]
            }
          ]
        });
      });

      it("should support short circuiting", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: "<img [class]=\"`${'b a' && 'd c'}`\" />",
              angularOutput: "<img [class]=\"`${'b a' && 'c d'}`\" />",

              errors: 1,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            {
              angular: "<img [ngClass]=\"`${'b a' && 'd c'}`\" />",
              angularOutput: "<img [ngClass]=\"`${'b a' && 'c d'}`\" />",

              errors: 1,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });

      it("should lint classes around expressions", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            // 1st pass of multi pass fix
            {
              angular: "<img [class]=\"`b a ${'d c'} f e`\" />",
              angularOutput: "<img [class]=\"`a b ${'d c'} e f`\" />",

              errors: 3,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            // 2nd pass of multi pass fix
            {
              angular: "<img [class]=\"`a b ${'d c'} e f`\" />",
              angularOutput: "<img [class]=\"`a b ${'c d'} e f`\" />",

              errors: 1,
              options: [{ attributes: [["\\[class\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },

            // 1st pass of multi pass fix
            {
              angular: "<img [ngClass]=\"`b a ${'d c'} f e`\" />",
              angularOutput: "<img [ngClass]=\"`a b ${'d c'} e f`\" />",

              errors: 3,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            },
            // 2nd pass of multi pass fix
            {
              angular: "<img [ngClass]=\"`a b ${'d c'} e f`\" />",
              angularOutput: "<img [ngClass]=\"`a b ${'c d'} e f`\" />",

              errors: 1,
              options: [{ attributes: [["\\[ngClass\\]", [{ match: MatcherType.String }]]], order: "asc" }]
            }
          ]
        });
      });

      it("should support multiline template literal types", () => {

        const dirty = dedent`
          b a
          d c
        `;

        const clean = dedent`
          a b
          c d
        `;

        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              angular: `<img [class]="\`${dirty}\`" />`,
              angularOutput: `<img [class]="\`${clean}\`" />`,

              errors: 1,
              options: [{ order: "asc" }]
            },
            {
              angular: `<img [ngClass]="\`${dirty}\`" />`,
              angularOutput: `<img [ngClass]="\`${clean}\`" />`,

              errors: 1,
              options: [{ order: "asc" }]
            }
          ]
        });
      });

      it("should not crash on dynamic [class] expression (no literal)", () => {
        lint(enforceConsistentClassOrder, {
          valid: [
            {
              // Dynamic computed class expression – previously could crash parser
              // when parent.source was unavailable.
              angular: `<icon [class]="styles.icon({ disabled: disabled })" />`
            }
          ]
        });
      });

      it("should not crash on dynamic [ngClass] expression (no literal)", () => {
        lint(enforceConsistentClassOrder, {
          valid: [
            {
              angular: `<icon [ngClass]="styles.icon({ disabled: disabled })" />`
            }
          ]
        });
      });

      it("should continue handling literal map keys without crashing", () => {
        lint(enforceConsistentClassOrder, {
          invalid: [
            {
              // Sanity check: object-literal keys are still parsed and reordered
              angular: `<img [class]="{ 'b a': true, 'd c': false }" />`,
              angularOutput: `<img [class]="{ 'a b': true, 'c d': false }" />`,

              errors: 2,
              options: [{ order: "asc" }]
            }
          ]
        });
      });
    });

  });

  // #177
  it("should be able to differentiate between overlapping object keys", () => {
    lint(noUnnecessaryWhitespace, {
      invalid: [
        {
          angular: `<img [class]="{
            'lg:rounded-r-lg ': true,
            'rounded-r-lg ': true,
          }" />`,
          angularOutput: `<img [class]="{
            'lg:rounded-r-lg': true,
            'rounded-r-lg': true,
          }" />`,

          errors: 2
        }
      ]
    });
  });

  it("should correctly create object paths", () => {
    lint(enforceConsistentClassOrder, {
      invalid: [
        {
          angular: `<img [class]="{
            'root': {
              'nested': {
                'level-2': [{
                    'matched': 'b a',
                    'ignored': 'b a',
                  }]
              },
            },
          }" />`,
          angularOutput: `<img [class]="{
            'root': {
              'nested': {
                'level-2': [{
                    'matched': 'a b',
                    'ignored': 'b a',
                  }]
              },
            },
          }" />`,

          errors: 1,
          options: [{
            attributes: [
              ["\\[class\\]", [
                {
                  match: MatcherType.ObjectValue,
                  pathPattern: `root.nested\\["level-2"\\]\\[\\d+\\].matched`
                }
              ]]
            ],
            order: "asc"
          }]
        }
      ]
    });
  });

  // #274
  it("should support bound attribute names", () => {
    lint(noRestrictedClasses, {
      invalid: [
        {
          angular: `<img [class.restricted]="true" />`,
          angularOutput: `<img [class.allowed]="true" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        }
      ]
    });
  });

  // #446
  it("should not treat the value of bound attribute names as classes", () => {
    lint(noUnknownClasses, {
      valid: [
        { angular: `<span [class.opacity-50]="status === 'DELETED'"></span>` },
        { angular: `<span [class.hidden]="mode !== 'heatmap'"></span>` },
        { angular: `<span [class.font-bold]="sortBy === 'name'"></span>` }
      ]
    });

    lint(noRestrictedClasses, {
      invalid: [
        {
          angular: `<img [class.restricted]="mode !== 'restricted'" />`,
          angularOutput: `<img [class.allowed]="mode !== 'restricted'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [class.restricted]="isActive ? 'restricted' : 'restricted'" />`,
          angularOutput: `<img [class.allowed]="isActive ? 'restricted' : 'restricted'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [class.restricted]="'restricted'" />`,
          angularOutput: `<img [class.allowed]="'restricted'" />`,

          errors: 1,
          options: [{
            attributes: ["\\[class\\..*\\]"],
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        }
      ]
    });
  });

  it("should not treat strings nested in the left side of a logical and as classes", () => {
    lint(noRestrictedClasses, {
      invalid: [
        {
          angular: `<img [class]="mode === 'restricted' && 'restricted'" />`,
          angularOutput: `<img [class]="mode === 'restricted' && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [class]="(mode === 'restricted' || isActive) && 'restricted'" />`,
          angularOutput: `<img [class]="(mode === 'restricted' || isActive) && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [class]="modes['restricted'] && 'restricted'" />`,
          angularOutput: `<img [class]="modes['restricted'] && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [ngClass]="mode === 'restricted' && 'restricted'" />`,
          angularOutput: `<img [ngClass]="mode === 'restricted' && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [ngClass]="(mode === 'restricted' || isActive) && 'restricted'" />`,
          angularOutput: `<img [ngClass]="(mode === 'restricted' || isActive) && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [ngClass]="modes['restricted'] && 'restricted'" />`,
          angularOutput: `<img [ngClass]="modes['restricted'] && 'allowed'" />`,

          errors: 1,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        }
      ]
    });
  });

  it("should still lint the right side of a logical and nested in the left side of a logical or", () => {
    lint(noRestrictedClasses, {
      invalid: [
        {
          angular: `<img [class]="isActive && 'restricted' || 'restricted'" />`,
          angularOutput: `<img [class]="isActive && 'allowed' || 'allowed'" />`,

          errors: 2,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        },
        {
          angular: `<img [ngClass]="isActive && 'restricted' || 'restricted'" />`,
          angularOutput: `<img [ngClass]="isActive && 'allowed' || 'allowed'" />`,

          errors: 2,
          options: [{
            restrict: [
              { fix: "allowed", pattern: "restricted" }
            ]
          }]
        }
      ]
    });
  });

});
