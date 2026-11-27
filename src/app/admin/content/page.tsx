import { requireAdmin } from "@/lib/auth";
import { getContent } from "@/lib/settings";
import { Area, Card, Check, PageTitle, Text } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { saveContent } from "../actions";

export const metadata = { title: "Homepage and content" };

function ImageField({ label, name, value }: { label: string; name: string; value: string }) {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <Text label={`${label} (path or URL)`} name={name} defaultValue={value} />
      <label className="block">
        <span className="field-label">…or upload a new one</span>
        <input type="file" name={`${name}File`} accept="image/*" className="text-sm text-chrome" />
      </label>
    </div>
  );
}

export default async function ContentAdmin() {
  await requireAdmin("content");
  const c = await getContent();
  return (
    <div>
      <PageTitle title="Homepage and content" sub="Changes go live as soon as you publish." />
      <AdminForm action={saveContent} submitLabel="Publish changes" buttonClass="btn btn-primary">
        <div className="space-y-6">
          <Card title="Announcement bar">
            <div className="grid gap-3 md:grid-cols-3">
              <Text label="Text" name="promoText" defaultValue={c.promoBar.text} className="md:col-span-2" />
              <Text label="Link" name="promoHref" defaultValue={c.promoBar.href} />
            </div>
            <Check label="Show the bar" name="promoEnabled" defaultChecked={c.promoBar.enabled} className="mt-3" />
          </Card>

          <Card title="Hero">
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Small heading" name="heroEyebrow" defaultValue={c.hero.eyebrow} />
              <Text label="Headline" name="heroTitle" defaultValue={c.hero.title} />
              <Text label="Subheading" name="heroSubtitle" defaultValue={c.hero.subtitle} className="md:col-span-2" />
              <Text label="Button label" name="heroCtaLabel" defaultValue={c.hero.ctaLabel} />
              <Text label="Button link" name="heroCtaHref" defaultValue={c.hero.ctaHref} />
              <Text label="Second button label" name="heroSecondaryLabel" defaultValue={c.hero.secondaryLabel} hint="Leave empty to hide." />
              <Text label="Second button link" name="heroSecondaryHref" defaultValue={c.hero.secondaryHref} />
            </div>
            <div className="mt-4 space-y-4">
              <ImageField label="Main image (also used on mobile)" name="heroImage" value={c.hero.image} />
              <ImageField label="Left image (desktop)" name="heroSide1" value={c.hero.sideImages[0] ?? ""} />
              <ImageField label="Right image (desktop)" name="heroSide2" value={c.hero.sideImages[1] ?? ""} />
              <Text label="Background video URL (optional, .mp4)" name="heroVideoUrl" defaultValue={c.hero.videoUrl} hint="Plays muted in place of the main image. Put the file in public/media/ and enter /media/your-file.mp4. Keep it under ~5 MB." />
            </div>
          </Card>

          <Card title="Campaign banner">
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Small heading" name="campaignEyebrow" defaultValue={c.campaign.eyebrow} />
              <Text label="Headline" name="campaignTitle" defaultValue={c.campaign.title} />
              <Area label="Text" name="campaignBody" defaultValue={c.campaign.body} rows={3} className="md:col-span-2" />
              <Text label="Button label" name="campaignCtaLabel" defaultValue={c.campaign.ctaLabel} />
              <Text label="Button link" name="campaignCtaHref" defaultValue={c.campaign.ctaHref} />
            </div>
            <div className="mt-4">
              <ImageField label="Image" name="campaignImage" value={c.campaign.image} />
            </div>
          </Card>

          <Card title="Brand pillars">
            <div className="grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Text label={`Pillar ${i + 1} title`} name={`pillarTitle${i}`} defaultValue={c.pillars[i]?.title ?? ""} />
                  <Area label="Text" name={`pillarBody${i}`} defaultValue={c.pillars[i]?.body ?? ""} rows={3} />
                </div>
              ))}
            </div>
          </Card>

          <Card title="Brand story (homepage)">
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Small heading" name="storyEyebrow" defaultValue={c.story.eyebrow} />
              <Text label="Headline" name="storyTitle" defaultValue={c.story.title} />
              <Area label="Text" name="storyBody" defaultValue={c.story.body} rows={3} className="md:col-span-2" />
            </div>
            <div className="mt-4">
              <ImageField label="Background image" name="storyImage" value={c.story.image} />
            </div>
          </Card>

          <Card title="About page">
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Headline" name="aboutTitle" defaultValue={c.about.title} />
              <Area label="Intro" name="aboutIntro" defaultValue={c.about.intro} rows={3} />
              <Area label="Philosophy" name="aboutPhilosophy" defaultValue={c.about.philosophy} rows={3} />
              <Area label="Mission" name="aboutMission" defaultValue={c.about.mission} rows={3} />
              <Area label="Vision" name="aboutVision" defaultValue={c.about.vision} rows={3} />
              <Area label="What makes us different" name="aboutDifference" defaultValue={c.about.difference} rows={3} />
              <Area label="Quality commitment" name="aboutQuality" defaultValue={c.about.quality} rows={3} />
            </div>
          </Card>

          <Card title="FAQ">
            <Area
              label="Questions and answers"
              name="faq"
              rows={16}
              defaultValue={c.faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n")}
              hint="Write each item as a line starting with “Q:” followed by a line starting with “A:”."
            />
          </Card>
        </div>
      </AdminForm>
    </div>
  );
}
