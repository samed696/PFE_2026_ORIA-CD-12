-- CreateIndex
CREATE INDEX "Enterprise_sector_idx" ON "Enterprise"("sector");

-- CreateIndex
CREATE INDEX "Enterprise_createdAt_idx" ON "Enterprise"("createdAt");

-- CreateIndex
CREATE INDEX "Filiere_program_idx" ON "Filiere"("program");

-- CreateIndex
CREATE INDEX "Filiere_institution_idx" ON "Filiere"("institution");

-- CreateIndex
CREATE INDEX "Filiere_formula_idx" ON "Filiere"("formula");

-- CreateIndex
CREATE INDEX "FiliereBac_type_idx" ON "FiliereBac"("type");

-- CreateIndex
CREATE INDEX "FiliereBac_filiereId_idx" ON "FiliereBac"("filiereId");

-- CreateIndex
CREATE INDEX "FiliereScore_bacType_idx" ON "FiliereScore"("bacType");

-- CreateIndex
CREATE INDEX "JobOffer_enterpriseId_idx" ON "JobOffer"("enterpriseId");

-- CreateIndex
CREATE INDEX "JobOffer_isActive_idx" ON "JobOffer"("isActive");

-- CreateIndex
CREATE INDEX "JobOffer_createdAt_idx" ON "JobOffer"("createdAt");

-- CreateIndex
CREATE INDEX "MarketSignal_domain_idx" ON "MarketSignal"("domain");

-- CreateIndex
CREATE INDEX "MarketSignal_demandLevel_idx" ON "MarketSignal"("demandLevel");

-- CreateIndex
CREATE INDEX "MarketTrend_domain_idx" ON "MarketTrend"("domain");

-- CreateIndex
CREATE INDEX "MarketTrend_category_idx" ON "MarketTrend"("category");

-- CreateIndex
CREATE INDEX "MarketTrend_trendYear_idx" ON "MarketTrend"("trendYear");

-- CreateIndex
CREATE INDEX "MarketTrend_demandLevel_idx" ON "MarketTrend"("demandLevel");

-- CreateIndex
CREATE INDEX "Notification_studentId_idx" ON "Notification"("studentId");

-- CreateIndex
CREATE INDEX "Notification_readAt_idx" ON "Notification"("readAt");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX "Notification_priority_idx" ON "Notification"("priority");

-- CreateIndex
CREATE INDEX "OrientationTest_studentId_idx" ON "OrientationTest"("studentId");

-- CreateIndex
CREATE INDEX "RecommendationReport_studentId_idx" ON "RecommendationReport"("studentId");

-- CreateIndex
CREATE INDEX "RequiredSkill_name_idx" ON "RequiredSkill"("name");

-- CreateIndex
CREATE INDEX "Roadmap_studentId_idx" ON "Roadmap"("studentId");

-- CreateIndex
CREATE INDEX "Student_bacType_idx" ON "Student"("bacType");

-- CreateIndex
CREATE INDEX "Student_FG_idx" ON "Student"("FG");

-- CreateIndex
CREATE INDEX "Student_createdAt_idx" ON "Student"("createdAt");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
