import { motion } from 'framer-motion';

export function Logo({ size = 'lg', animate = true }: { size?: 'sm' | 'lg'; animate?: boolean }) {
  const big = size === 'lg';
  return (
    <div className="relative select-none text-center leading-none">
      <motion.div
        initial={animate ? { opacity: 0, y: 12, letterSpacing: '0.5em' } : false}
        animate={{ opacity: 1, y: 0, letterSpacing: big ? '0.16em' : '0.14em' }}
        transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
        className={`font-display gold-text font-black ${big ? 'text-5xl sm:text-6xl' : 'text-2xl'}`}
        style={{ filter: 'drop-shadow(0 2px 0 rgba(90,58,8,.9)) drop-shadow(0 0 18px rgba(245,200,76,.35))' }}
      >
        LUCKY
      </motion.div>
      <motion.div
        initial={animate ? { opacity: 0, scaleX: 0.4 } : false}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.9, delay: animate ? 0.45 : 0 }}
        className={`font-tech font-semibold uppercase ${big ? 'mt-2 text-base tracking-[0.62em]' : 'mt-0.5 text-[9px] tracking-[0.55em]'}`}
        style={{ color: '#fff', textShadow: '0 0 6px #ff2fd6, 0 0 16px #ff2fd6, 0 0 28px #8a5bff', paddingLeft: '0.6em' }}
      >
        District
      </motion.div>
    </div>
  );
}
