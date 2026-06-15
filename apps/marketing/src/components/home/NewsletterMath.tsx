/**
 * The emotional centerpiece: one dark espresso band, almost pure typography.
 * Names the real problem (the reader is the family's only system) instead of
 * listing features.
 */
export function NewsletterMath() {
	return (
		<section className="bg-espresso">
			<div
				className="relative overflow-hidden"
				style={{
					backgroundImage:
						"radial-gradient(40rem 24rem at 85% -10%, hsl(128 30% 45% / 0.28), transparent 60%), radial-gradient(34rem 24rem at 0% 110%, hsl(36 40% 50% / 0.14), transparent 60%)",
				}}
			>
				<div className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
					<div className="mx-auto max-w-3xl text-center">
						<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[hsl(128_30%_72%)]">
							Tuesday, 8:47 PM
						</p>
						<h2 className="mb-0 mt-5 text-[clamp(2.1rem,4.6vw,3.4rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[hsl(40_30%_96%)]">
							Tonight&rsquo;s newsletter is 1,247 words.
							<br />
							<em className="font-normal italic text-[hsl(128_32%_74%)]">
								Fourteen of them change your week.
							</em>
						</h2>
						<p className="mx-auto mb-0 mt-7 max-w-[52ch] text-base leading-relaxed text-[hsl(38_18%_74%)] md:text-lg">
							Picture day. The signed form. A $12 fee in paragraph six, under
							the bake-sale recap. You don&rsquo;t drop these because you
							don&rsquo;t care — you drop them because you&rsquo;re the only
							system your family has.
						</p>
						<p className="mb-0 mt-7 font-display text-xl italic text-[hsl(40_30%_96%)] md:text-2xl">
							You shouldn&rsquo;t have to be.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
