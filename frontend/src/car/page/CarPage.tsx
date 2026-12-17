import type { CSSProperties } from "react";
import { MotionConfig, motion } from "framer-motion";
import { useMode, useTheme } from "../../hooks/useTheme";
import { cssVars } from "../../theme";
import { entrance, staggerContainer, staggerItem } from "../../motion";
import { AuroraBackground } from "../../components/AuroraBackground";
import { Navbar } from "../../components/Navbar";
import { CarFacts } from "./CarFacts";
import { CarFigure } from "./CarFigure";
import { LEAD } from "./facts";
import { RichText } from "./RichText";

/** /car: what changed in F1 in 2026, around a drawing of a generic 2026 car.
 *  No team is picked here, so the page wears the default tint. Wording must
 *  stay true after 2026: "2026" as a year, never "this season". Every claim
 *  and number lives in facts.ts with its source. */
export function CarPage() {
  const mode = useMode();
  const theme = useTheme();

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell" style={{ ...cssVars(theme), colorScheme: mode } as CSSProperties}>
        <AuroraBackground />
        <Navbar active="car" />

        <main className="content car-page">
          <motion.header
            className="car-page__header"
            variants={staggerContainer(0.08)}
            initial="hidden"
            animate="show"
          >
            <motion.p className="view__eyebrow" variants={staggerItem}>
              2026 rules
            </motion.p>
            <motion.h1 className="view__title" variants={staggerItem}>
              What changed in 2026
            </motion.h1>
            <motion.p className="section-lead" variants={staggerItem}>
              <RichText text={LEAD} />
            </motion.p>
          </motion.header>

          <motion.div variants={entrance} initial="hidden" animate="show">
            <CarFigure />
          </motion.div>

          <CarFacts />

          <footer className="footer car-page__footer">
            <nav className="footer__social" aria-label="Social links">
              <a href="https://github.com/Nem702/f1-tracker" target="_blank" rel="noreferrer">
                GitHub
              </a>
            </nav>
            <p className="footer__credit">
              Built by{" "}
              <a href="https://github.com/Nem702" target="_blank" rel="noreferrer">
                Nem702
              </a>{" "}
              · a skill-building project, not a finished product.
            </p>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}
