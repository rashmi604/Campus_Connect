import { CalendarDays, Compass, LayoutDashboard, Users } from 'lucide-react';
import { Container } from '../common/Container';
import { SectionHeading } from '../common/SectionHeading';
import { FeatureCard } from '../common/FeatureCard';
import { PLATFORM_FEATURES } from '../../utils/constants';

const ICON_MAP = {
  CalendarDays,
  Compass,
  Users,
  LayoutDashboard,
};

export function FeaturesSection() {
  return (
    <section id="discover" className="border-t border-slate-100 bg-white py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Platform Capabilities"
          title="Everything students need, organized in one hub"
          description="CampusConnect is being architected in modular phases to replace scattered notices with a focused, searchable campus experience."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_FEATURES.map((feature, index) => (
            <FeatureCard
              key={feature.id}
              icon={ICON_MAP[feature.icon]}
              title={feature.title}
              description={feature.description}
              tag={feature.tag}
              accent={feature.accent}
              index={index}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
