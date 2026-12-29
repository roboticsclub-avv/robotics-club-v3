"use client";

import React from "react";
import RequisitionForm from "./requisition/RequisitionForm";

export default function HardwareRequisitionSection() {
  return (
    <section className="section py-16 md:py-24 relative overflow-hidden" id="requisition">
      <div className="container">
        <div className="section-header-editorial">
          <div>
            <span className="section-label">04 — Lab Inventory</span>
            <h2 className="section-title">Component Requisition</h2>
          </div>
          <p className="section-description">
            Reserve microcontrollers, sensors, actuators, and test equipment from Lab A-609 for academic or club builds.
          </p>
        </div>

        <RequisitionForm isEmbedded={true} />
      </div>
    </section>
  );
}
