import type { CSSProperties } from "react";
import { MotionConfig, motion } from "framer-motion";
import { useMode, useTheme } from "../../hooks/useTheme";
import { cssVars } from "../../theme";
import { entrance, staggerContainer, staggerItem } from "../../motion";
import { AuroraBackground } from "../../components/AuroraBackground";
import { Navbar } from "../../components/Navbar";
import { CarFigure } from "./CarFigure";

/** /car: what changed in F1 in 2026, around a drawing of a generic 2026 car.
 *  No team is picked here, so the page wears the default tint. Wording must
 *  stay true after 2026: "2026" as a year, never "this season". */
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
              A generic car built to Formula 1's 2026 rules, drawn to scale. It
              isn't any one team's car, but it should look close to all of them.
              Switch the wings between Corner and Straight mode, look inside with
              See-through, or turn it to see it from above.
            </motion.p>
          </motion.header>

          <motion.div variants={entrance} initial="hidden" animate="show">
            <CarFigure />
          </motion.div>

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
