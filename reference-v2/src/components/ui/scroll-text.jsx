"use client";

import React from "react";
import { motion } from "motion/react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

const TextAnimation = ({
  as = "h1",
  text,
  classname = "",
  viewport = { amount: 0.2, once: true },
  style = {},
  ...props
}) => {
  const MotionComponent = motion[as] || motion.h2;

  return (
    <MotionComponent
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewport}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={cn(classname)}
      style={style}
      {...props}
    >
      {text}
    </MotionComponent>
  );
};

export default TextAnimation;
