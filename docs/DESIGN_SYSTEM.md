# LinkUp Design System & UI Specifications

## 1. Design Principles
LinkUp is a private, offline-first peer-to-peer communication platform. The interface emphasizes clarity, strong contrast, clean touch targets, and subtle feedback without unnecessary decorative noise or emojis.

---

## 2. Color System
| Semantic Role | Light Token | Dark Token | Purpose |
| :--- | :--- | :--- | :--- |
| `background` | `#F8FAFC` | `#0B0F19` | Primary app screen background |
| `surface` | `#FFFFFF` | `#141B2D` | Cards, headers, bottom navigation surfaces |
| `surfaceVariant` | `#F1F5F9` | `#1E293B` | Inputs, sub-actions, icon backgrounds |
| `primary` | `#2563EB` | `#3B82F6` | LinkUp Brand Blue primary action color |
| `primaryContainer` | `#EFF6FF` | `#1E3A8A` | Active tabs, banner containers |
| `text` | `#0F172A` | `#F8FAFC` | Primary text headings and body |
| `textSecondary` | `#475569` | `#94A3B8` | Subtitles and captions |
| `textMuted` | `#64748B` | `#64748B` | Timestamps and inactive labels |
| `border` | `#E2E8F0` | `#334155` | Dividers and card borders |
| `online` | `#10B981` | `#10B981` | Connected status indicators |
| `offline` | `#94A3B8` | `#64748B` | Offline status indicators |
| `error` | `#EF4444` | `#F87171` | Badges and destructive actions |

---

## 3. Typography Scale
| Variant | Size (dp) | Weight | Purpose |
| :--- | :--- | :--- | :--- |
| `display` | 32 | Bold (700) | Welcome titles |
| `xxl` | 24 | Bold (700) | Primary screen headers |
| `xl` | 20 | Bold (700) | Sub-headers and modal titles |
| `lg` | 18 | Bold (700) | Section headers |
| `md` | 16 | SemiBold (600) | Contact names, button labels |
| `sm` | 14 | Medium (500) | Body text, list items |
| `xs` | 12 | Regular / SemiBold | Captions, timestamps, badges |

---

## 4. Spacing Scale
- `xxs`: 2 dp
- `xs`: 4 dp
- `sm`: 8 dp
- `md`: 12 dp
- `lg`: 16 dp
- `xl`: 24 dp
- `xxl`: 32 dp

---

## 5. Corner Radii
- `xs`: 4 dp
- `sm`: 8 dp
- `md`: 12 dp (Default Cards & Inputs)
- `lg`: 16 dp (Banners & Modals)
- `xl`: 24 dp (Pill Buttons & Input Capsules)
- `full`: 9999 dp (Avatars & Badges)

---

## 6. Vector Icon Engine
All 37 interface icons are rendered using crisp vector shapes via `src/components/common/Icon.tsx`. Zero Unicode emojis are used for UI controls.

---

## 7. Accessibility & Motion
- **TalkBack Readiness**: All interactive elements specify `accessibilityLabel`, `accessibilityRole="button"`, and `accessibilityState`.
- **System Window Insets**: Headers and bottom navigation dynamically adapt to Android gesture insets using `useSafeAreaInsets()`.
