export const registry = {
  "source": "https://github.com/emilkowalski/skills.git",
  "revision": "64eb3deb9a5fbfa041faf783e0bc3fd635872e9c",
  "license": "MIT",
  "scope": "19 skills listed in the upstream README",
  "skills": [
    {
      "id": "animation-performance",
      "trigger": "animation performance|drop(?:ped|ping)? frames|jank",
      "guidance": "Profile representative interactions and keep per-frame work off the layout path.",
      "files": {
        "SKILL.md": "6481e7a611b54c0d1d229ac3ac516c05648e63aa79de88c0a1bdc5ae2666ab80"
      }
    },
    {
      "id": "break-ui",
      "trigger": "stress test|break (?:the )?ui|overflow|worst.case data",
      "guidance": "Exercise empty, loading, error and extreme content at representative viewport widths.",
      "files": {
        "CATALOG.md": "80522dcc81039bf317bce5adcb7b499e9d9da3c98952abb4dfb34ba6c1c32360",
        "SKILL.md": "fb126d176f3b6bf7dfe71f2ae6620ab3dd81e6282c672a1801720055addfce18"
      }
    },
    {
      "id": "animate-expo",
      "trigger": "react native|\\bexpo\\b",
      "guidance": "Use platform reduced-motion settings and keep gesture animation on the UI thread.",
      "files": {
        "RECIPES.md": "31373774c7eef1d3d9f366b638fa2b722f9c730a98e292cda1aa7df2c2b39a56",
        "SKILL.md": "67e5d2ebe23b3edf52ce9d399532f2ead2bd7eff127919dd1c3bbe489b04dd4d"
      }
    },
    {
      "id": "remove-animations",
      "trigger": "remove (?:unnecessary )?(?:animations?|motion)|reduce motion",
      "guidance": "Preserve interaction feedback while removing distracting or nonessential motion.",
      "files": {
        "SKILL.md": "228d98a3d05637f2ff8fc2d1c2bd88c14783c8c901105cac39a7ae24a4d3e408"
      }
    },
    {
      "id": "review-animations",
      "trigger": "review .*animat|motion audit",
      "guidance": "Review motion purpose, duration, interruption, and reduced-motion behavior.",
      "files": {
        "SKILL.md": "9ceb5072ce5d5e51b07efa60817c66d06fc6492b7900b44dff5ff0f8f7bcf188",
        "STANDARDS.md": "2d2c28e9fe98dd55a879bafa1684827c812eb31f6b63fe578141d3978ddc664e"
      }
    },
    {
      "id": "improve-animations",
      "trigger": "improve .*animat|audit .*animat",
      "guidance": "Inventory motion and prioritize specific improvements by user impact.",
      "files": {
        "AUDIT.md": "90312d201cd8ce7dc8add4147570cd47cdb6c901e9980951d9f7b4851b738524",
        "PLAN-TEMPLATE.md": "e25250c49937e183cca5bc42a057d9f5407a0cacd30d0aad1a4b6d59d7b2a844",
        "SKILL.md": "632be90e04261192112571b05abd5708fbb846808a4a7780717ee206daa6c6f6"
      }
    },
    {
      "id": "find-animation-opportunities",
      "trigger": "animation opportunities|motion opportunities",
      "guidance": "Suggest motion only where it clarifies feedback, hierarchy, or continuity.",
      "files": {
        "SKILL.md": "331479e0d867f90d637ef3ef1bdbbd38498d144ab493442afdfbc138abc751b4"
      }
    },
    {
      "id": "choreograph",
      "trigger": "choreograph|stagger|sequenced motion",
      "guidance": "Choose which elements lead and avoid delaying the interactive state.",
      "files": {
        "RECIPES.md": "c256ff760f42d905b19f97becd2c0caaf40a95b41b49770c973281374c9600cf",
        "SKILL.md": "0a6802bb2fd5a3993842d48332b8ab56ae5bab369ffa8700f85f6fcff56b8478"
      }
    },
    {
      "id": "gestures",
      "trigger": "swipe|drag gesture|bottom sheet",
      "guidance": "Keep gestures interruptible and provide an accessible non-gesture action.",
      "files": {
        "SKILL.md": "1928c86cce924a2a178ddd156ba5ed0f184665a1f95b549724ffb5ae703e994f"
      }
    },
    {
      "id": "mobile-native",
      "trigger": "mobile layout|responsive|safe.area|mobile web",
      "guidance": "Verify narrow viewports, touch targets, safe areas, keyboard and orientation.",
      "files": {
        "SKILL.md": "705e267bc47ea61e4c6f94d121efeebdb994055f482673b8a72f4a0dd62f1968"
      }
    },
    {
      "id": "ask-sonner",
      "trigger": "\\bsonner\\b|toast",
      "guidance": "Reuse the existing notification component and ensure actionable messages are accessible.",
      "files": {
        "API.md": "0e0c44a4a28c5f2ceaefc5fb215bf75febe29166066dd502fc7a47ef390c0593",
        "SKILL.md": "4350ebfef0437875de80cc989059900b21ad621ea09f4709cc2917e7dee82d46"
      }
    },
    {
      "id": "pick-ui-library",
      "trigger": "ui library|component library",
      "guidance": "Check existing UI primitives and dependencies before selecting a library.",
      "files": {
        "SKILL.md": "db10dc6b2a0c340d873f69e35140ceb3c929e15664b33fcacd1ecb25c5574df3"
      }
    },
    {
      "id": "prototype",
      "trigger": "ui prototype|prototype .*interface",
      "guidance": "Prototype the interaction with the existing UI primitives and compare realistic states.",
      "files": {
        "PICKER.md": "6c1d7a8d1f34dbc83a2e2068cd49f42107f1d02fb4e80369bb4e978d1e026b8d",
        "SKILL.md": "30def86c5a5a0794a954b2a046d24c847c7129f316d79892abff73d54d79adc0"
      }
    },
    {
      "id": "apple-design",
      "trigger": "apple design|fluid interface",
      "guidance": "Preserve continuity, direct manipulation and platform interaction conventions.",
      "files": {
        "SKILL.md": "7fbacf928637e136da6d475358d0639667a3637ba772f03f8e815bb4c0b86946"
      }
    },
    {
      "id": "animation-vocabulary",
      "trigger": "animation vocabulary|motion terminology",
      "guidance": "Describe the motion by its intent, timing, easing and spatial behavior.",
      "files": {
        "SKILL.md": "42df33f1583483cc441fcd76693b3399148602705d2e9b8a26665d6b1951cd0b"
      }
    },
    {
      "id": "learn-taste",
      "trigger": "learn taste|capture design preferences",
      "guidance": "Propose durable preference edits for owner review before recording them.",
      "files": {
        "SKILL.md": "d624b8cd475eec24c5dc3f49b0380b56c8dab8399df11b92d7c9685aa8d4d33e"
      }
    },
    {
      "id": "animate",
      "trigger": "\\banimation\\bs?|\\banimate\\b|reduced.motion",
      "guidance": "Respect reduced-motion settings and prefer transform and opacity where practical.",
      "files": {
        "RECIPES.md": "129cddcba35dedacd307ef2de7f2c71e6d23efd9c1756dde44168241207581f9",
        "SKILL.md": "4ce49ea635ec175b45552bae070ea07b2d6aa5367047994250c1c095b71c8585"
      }
    },
    {
      "id": "emil-design-eng",
      "trigger": "design system|user interface|ui design|factory (?:digital )?twin (?:ui|dashboard)",
      "guidance": "Reuse established UI patterns and verify responsive, accessible interaction states.",
      "files": {
        "SKILL.md": "cdbfe467e6c9a4940c3a19e795cecf1ba659378d7412e06c245c6ae49da47da6"
      }
    },
    {
      "id": "ask-emil",
      "trigger": "ask emil|which design skill",
      "guidance": "Choose the most specific skill for the requested design work.",
      "files": {
        "SKILL.md": "b14d6fec27af1ce59e48c5444520c08abc3ae90e93e1843e19ca382512ac6233"
      }
    }
  ]
};
