import {
  array,
  description,
  literal,
  number,
  optional,
  picklist,
  pipe,
  strictObject,
  string,
  union
} from "valibot";

import { DEFAULT_SELECTORS } from "better-tailwindcss:options/default-options.js";
import * as presets from "better-tailwindcss:options/presets.js";
import { MatcherType, SelectorKind } from "better-tailwindcss:types/rule.js";

import type { GenericSchema, InferInput, InferOutput } from "valibot";


const STRING_SELECTOR_MATCHER_SCHEMA = strictObject({
  type: pipe(
    literal(MatcherType.String),
    description("Matcher type that will be applied.")
  )
});

const OBJECT_KEY_SELECTOR_MATCHER_SCHEMA = strictObject({
  path: optional(pipe(
    string(),
    description("Regular expression that filters the object key and matches the content for further processing in a group.")
  )),
  type: pipe(
    literal(MatcherType.ObjectKey),
    description("Matcher type that will be applied.")
  )
});

const OBJECT_VALUE_SELECTOR_MATCHER_SCHEMA = strictObject({
  path: optional(pipe(
    string(),
    description("Regular expression that filters the object value and matches the content for further processing in a group.")
  )),
  type: pipe(
    literal(MatcherType.ObjectValue),
    description("Matcher type that will be applied.")
  )
});

const ANONYMOUS_FUNCTION_RETURN_SELECTOR_MATCHER_SCHEMA = strictObject({
  match: pipe(
    array(union([
      STRING_SELECTOR_MATCHER_SCHEMA,
      OBJECT_KEY_SELECTOR_MATCHER_SCHEMA,
      OBJECT_VALUE_SELECTOR_MATCHER_SCHEMA
    ])),
    description("List of nested matchers that target the return value of anonymous functions.")
  ),
  type: pipe(
    literal(MatcherType.AnonymousFunctionReturn),
    description("Matcher type that will be applied.")
  )
});


const SELECTOR_MATCH_SCHEMA = pipe(
  optional(
    array(
      union([
        STRING_SELECTOR_MATCHER_SCHEMA,
        OBJECT_KEY_SELECTOR_MATCHER_SCHEMA,
        OBJECT_VALUE_SELECTOR_MATCHER_SCHEMA,
        ANONYMOUS_FUNCTION_RETURN_SELECTOR_MATCHER_SCHEMA
      ])
    )
  ),
  description("Optional list of matchers that will be applied.")
);

const SELECTOR_NAME_SCHEMA = pipe(
  string(),
  description("Regular expression for names that should be linted.")
);

const CALLEE_SELECTOR_PATH_SCHEMA = pipe(
  string(),
  description("Regular expression for callee paths that should be linted.")
);

const TAG_SELECTOR_PATH_SCHEMA = pipe(
  string(),
  description("Regular expression for tag paths that should be linted.")
);

const CALLEE_SELECTOR_TARGET_VALUE_SCHEMA = optional(
  union([
    literal("all"),
    literal("first"),
    literal("last"),
    number()
  ])
);

const CALLEE_SELECTOR_TARGET_ARGUMENT_SCHEMA = pipe(
  CALLEE_SELECTOR_TARGET_VALUE_SCHEMA,
  description("Optional argument target for call arguments: index, first, last, or all.")
);

const CALLEE_SELECTOR_TARGET_CALL_SCHEMA = pipe(
  CALLEE_SELECTOR_TARGET_VALUE_SCHEMA,
  description("Optional call target for curried callees: index, first, last, or all.")
);

const CALLEE_SELECTOR_LEGACY_CALL_TARGET_SCHEMA = pipe(
  optional(
    union([
      literal("all"),
      literal("first"),
      literal("last"),
      number()
    ])
  ),
  description("Optional call target for curried callees: index, first, last, or all.")
);

const ATTRIBUTE_SELECTOR_SCHEMA = strictObject({
  kind: pipe(
    literal(SelectorKind.Attribute),
    description("Selector kind that determines where matching is applied.")
  ),
  match: SELECTOR_MATCH_SCHEMA,
  name: SELECTOR_NAME_SCHEMA
});

const CALLEE_SELECTOR_SCHEMA = union([
  strictObject({
    callTarget: CALLEE_SELECTOR_LEGACY_CALL_TARGET_SCHEMA,
    kind: pipe(
      literal(SelectorKind.Callee),
      description("Selector kind that determines where matching is applied.")
    ),
    match: SELECTOR_MATCH_SCHEMA,
    name: SELECTOR_NAME_SCHEMA,
    path: optional(CALLEE_SELECTOR_PATH_SCHEMA),
    targetArgument: CALLEE_SELECTOR_TARGET_ARGUMENT_SCHEMA,
    targetCall: CALLEE_SELECTOR_TARGET_CALL_SCHEMA
  }),
  strictObject({
    callTarget: CALLEE_SELECTOR_LEGACY_CALL_TARGET_SCHEMA,
    kind: pipe(
      literal(SelectorKind.Callee),
      description("Selector kind that determines where matching is applied.")
    ),
    match: SELECTOR_MATCH_SCHEMA,
    name: optional(SELECTOR_NAME_SCHEMA),
    path: CALLEE_SELECTOR_PATH_SCHEMA,
    targetArgument: CALLEE_SELECTOR_TARGET_ARGUMENT_SCHEMA,
    targetCall: CALLEE_SELECTOR_TARGET_CALL_SCHEMA
  })
]);

const TAG_SELECTOR_SCHEMA = union([
  strictObject({
    kind: pipe(
      literal(SelectorKind.Tag),
      description("Selector kind that determines where matching is applied.")
    ),
    match: SELECTOR_MATCH_SCHEMA,
    name: SELECTOR_NAME_SCHEMA,
    path: optional(TAG_SELECTOR_PATH_SCHEMA)
  }),
  strictObject({
    kind: pipe(
      literal(SelectorKind.Tag),
      description("Selector kind that determines where matching is applied.")
    ),
    match: SELECTOR_MATCH_SCHEMA,
    name: optional(SELECTOR_NAME_SCHEMA),
    path: TAG_SELECTOR_PATH_SCHEMA
  })
]);

const VARIABLE_SELECTOR_SCHEMA = strictObject({
  kind: pipe(
    literal(SelectorKind.Variable),
    description("Selector kind that determines where matching is applied.")
  ),
  match: SELECTOR_MATCH_SCHEMA,
  name: SELECTOR_NAME_SCHEMA
});

const SELECTOR_UNION_SCHEMA = union([
  ATTRIBUTE_SELECTOR_SCHEMA,
  CALLEE_SELECTOR_SCHEMA,
  TAG_SELECTOR_SCHEMA,
  VARIABLE_SELECTOR_SCHEMA
]);

// #444
export const SELECTOR_SCHEMA: GenericSchema<
  InferInput<typeof SELECTOR_UNION_SCHEMA>,
  InferOutput<typeof SELECTOR_UNION_SCHEMA>
> = SELECTOR_UNION_SCHEMA;

export type Selector = InferOutput<typeof SELECTOR_SCHEMA>;

export type PresetName = keyof typeof presets;

export const PRESET_NAME_SCHEMA = pipe(
  picklist(Object.keys(presets) as PresetName[]),
  description("Name of a preset whose selectors are used in its place.")
);

const SELECTOR_OR_PRESET_NAME_SCHEMA = union([SELECTOR_SCHEMA, PRESET_NAME_SCHEMA]);

export const SELECTORS_SCHEMA = pipe(
  array(SELECTOR_OR_PRESET_NAME_SCHEMA),
  description("Selectors or preset names that replace the default selectors.")
);

export const EXTENDS_SELECTORS_SCHEMA = strictObject({
  extends: pipe(
    array(SELECTOR_OR_PRESET_NAME_SCHEMA),
    description("Selectors or preset names that are added to the default selectors. In rule options, they are added to the selectors from the settings instead.")
  )
});

export const SELECTORS_OPTION_SCHEMA = strictObject({
  selectors: optional(
    pipe(
      union([SELECTORS_SCHEMA, EXTENDS_SELECTORS_SCHEMA]),
      description("Either an array of selectors or preset names that replaces the default selectors, or an object whose `extends` selectors or preset names are added to them. In rule options, both apply to the selectors from the settings instead of the defaults.")
    ),
    DEFAULT_SELECTORS
  )
});

export type SelectorsOptions = InferOutput<typeof SELECTORS_OPTION_SCHEMA>;
