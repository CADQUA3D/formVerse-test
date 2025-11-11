import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Calendar, Check, X } from "lucide-react";
import pricingData from "@/data/pricing.json";
import visa from "@/assets/Pricing/visa.webp";
import paytm from "@/assets/Pricing/paytm.webp";
import gpay from "@/assets/Pricing/gpay.webp";
import mastercard from "@/assets/Pricing/mastercard.webp";
import SecondaryButton from "@/components/common/SecondaryButton";
import Button from "@/components/common/Button";

const Pricing = () => {
  const [isIndiaRegion, setIsIndiaRegion] = useState(true);
  const [activeTab, setActiveTab] = useState("image-to-cad");

  const [selectedCreditsOption, setSelectedCreditsOption] = useState<
    number | null
  >(1);

  const { image_to_cad, marketplace } = pricingData.pricing;

  const formatPrice = (
    inrPrice: number | string,
    usdPrice: number | string
  ) => {
    if (typeof inrPrice === "string") return inrPrice;
    return isIndiaRegion ? `₹${inrPrice.toLocaleString()}` : `$${usdPrice}`;
  };

  const formatCreditsPerDollar = (
    credits: number | string,
    price: number | string
  ) => {
    if (typeof credits === "string" || typeof price === "string")
      return "Custom";
    const numPrice = isIndiaRegion ? (price as number) : (price as number);
    const creditsPerUnit = (credits as number) / (numPrice as number);
    return isIndiaRegion
      ? `${creditsPerUnit.toFixed(1)} credits/₹`
      : `${creditsPerUnit.toFixed(1)} credits/$`;
  };

  const plans = [
    {
      name: "FREE",
      badge: "3 Months",
      price: "$0",
      subtitle: "Trial users",
      users: "Trial users",
      credits: "10",
      creditLabel: "One time",
      features: [
        "3 low quality model",
        "Or 2 High quality models",
        "Or 1 High quality + 1 Low quality model",
      ],
      buttonText: "Subscribe",
      isPopular: false,
      isFree: true,
    },
    {
      name: "PRO",
      badge: "Most Popular",
      price: "$39",
      discountPrice: "FREE",
      subtitle: "Solo Creators",
      users: "Solo Creators",
      credits: "200",
      creditLabel: "Per month",
      features: ["66 Low quality models", "Or 40 High quality models"],
      buttonText: "Subscribe",
      isPopular: true,
      isFree: false,
    },
    {
      name: "ENTERPRISE",
      badge: null,
      price: "$149",
      discountPrice: null,
      subtitle: "Teams & Businesses",
      users: "Teams & Businesses",
      credits: "1000",
      creditLabel: "Per month",
      features: ["333 Low quality models", "200 High quality models"],
      buttonText: "Subscribe",
      isPopular: false,
      isFree: false,
      annualText: "Get Annual Plan",
      annualPrice: "$129",
    },
  ];

  const creditData = [
    {
      id: 1,
      type: "Starter",
      credits: 50,
      creditsPer: 0.3,
      price: 15,
      discount: 0,
      popular: false,
    },
    {
      id: 2,
      type: "Standard",
      credits: 100,
      creditsPer: 0.25,
      price: 25,
      discount: 17,
      popular: true,
    },
    {
      id: 3,
      type: "Popular",
      credits: 250,
      creditsPer: 0.2,
      price: 50,
      discount: 33,
      popular: false,
    },
    {
      id: 4,
      type: "Bulk",
      credits: 500,
      creditsPer: 0.18,
      price: 90,
      discount: 40,
      popular: false,
    },
  ];

  const plansTable = ["Free", "Pro", "Enterprise"];
  const perks = [
    { name: "Credit regeneration", values: [false, true, true] },
    { name: "Credit Rollover", values: [false, true, true] },
    { name: "Priority queue", values: [false, true, true] },
    { name: "Advance model parameters", values: [false, true, true] },
    { name: "Commercial Usage", values: [false, true, true] },
    { name: "Team collaboration", values: [false, false, true] },
    { name: "API Access", values: [false, false, true] },
    { name: "Custom integrations", values: [false, false, true] },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D] relative">
      <div
        className="absolute -top-60 left-0 h-full w-full"
        style={{
          backgroundImage: `
      radial-gradient(circle at 50% -800px, #002d6e, #002d6e, #000000, #000000, #000000, #000000)
    `,
          opacity: 0.8,
        }}
      ></div>
      <Navbar />

      <main className="container py-8 flex-grow pt-32 z-10">
        <div className="flex flex-col items-center mb-8">
          <span className="text-[20px] text-[#D9D9D9] font-bold mb-4">
            Pricing
          </span>
          <h1 className="text-[14px] font-bold">
            Choose a Premium plan and create your 3D models without limits.
          </h1>
          <span className="font-normal text-[#ffffff]/50 mb-4">
            Pay in various ways. Cancel anytime.
          </span>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <img src={visa} alt="Visa" className="h-6 w-auto object-contain" />
            <img
              src={gpay}
              alt="Google Pay"
              className="h-6 w-auto object-contain"
            />
            <img
              src={mastercard}
              alt="Mastercard"
              className="h-6 w-auto object-contain"
            />
            <img
              src={paytm}
              alt="Paytm"
              className="h-6 w-auto object-contain"
            />
          </div>
        </div>

        <div className="relative mx-10">
          {/* 🔵 Background Gradient - lowest z-index */}
          <div
            className="absolute bottom-6 rounded-lg z-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at center, #1489D4 0%, #1489d8 75%, #000000 100%)",
              filter: "blur(100px)",
              opacity: "0.5",
              width: "100%",
              height: "50%",
            }}
          ></div>
          <div className="relative z-10 flex flex-row justify-center rounded-[14px] bg-gradient-to-b from-[#0D0D0D] to-[#000B1B] text-white gap-10 subheadingfont px-4 py-8">
            {plans.map((plan, index) => (
              <>
                {plan.isPopular ? (
                  <div key={index} className="flex flex-row items-stretch">
                    <div className="-mr-4 flex items-center justify-center bg-[#8853FA]/20 rounded-l-[16px] w-[60px] h-full">
                      <span className="text-[20px] font-extrabold bg-gradient-to-r from-[#97DBFF]/30 to-[#C2A6FF]/30 bg-clip-text text-transparent rotate-[-90deg] whitespace-nowrap mr-4">
                        FIRST 1000 SUBSCRIBERS
                      </span>
                    </div>

                    <div
                      key={index}
                      className={`relative ${
                        plan.isFree ? "bg-transparent" : "bg-[#121A1E]"
                      } backdrop-blur-[108.62px] rounded-[16px] pb-4 flex flex-col w-[300px] z-10`}
                    >
                      {plan.isPopular && (
                        <div
                          className="absolute top-0 right-[-40px] flex justify-center items-center z-10 opacity-50 h-[240px] w-[300px]"
                          style={{
                            backgroundImage:
                              "radial-gradient(circle, #0997F6, transparent 75%)",
                            backgroundRepeat: "no-repeat",
                            backgroundPosition: "center",
                            backgroundSize: "300px 300px",
                            filter: "blur(60px)",
                          }}
                        ></div>
                      )}

                      <div className="flex items-center justify-between py-4 px-6 bg-black/20 backdrop-blur-[108.62px] rounded-t-[16px]">
                        <h3 className="text-[17.5px] font-bold text-[#D9D9D9]">
                          {plan.name}
                        </h3>
                        {plan.badge &&
                          (plan.isFree ? (
                            <div className="px-3 py-1 flex flex-row gap-2 rounded-full text-[14px] text-[#9D9D9D]/60 font-extrabold flex items-center gap-1">
                              <Calendar size={18} /> {plan.badge}
                            </div>
                          ) : (
                            <span className="relative z-20 inline-block px-3 py-1 rounded-full text-sm font-medium text-white">
                              <span
                                className="absolute inset-0 rounded-[8px] border-[1px] border-transparent bg-gradient-to-r from-[#1489D4] via-[#0E2533] to-[#01558C] p-[1px]"
                                style={{
                                  WebkitMask:
                                    "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                                  WebkitMaskComposite: "xor",
                                  maskComposite: "exclude",
                                }}
                              ></span>
                              <span className="relative z-10 px-2 py-1 text-[14px] font-extrabold bg-gradient-to-r from-[#1489D4] to-[#87C9F2] bg-clip-text text-transparent">
                                {plan.badge}
                              </span>
                            </span>
                          ))}
                      </div>

                      <div className="pt-3 px-6">
                        {plan.price && (
                          <>
                            <div className="text-[30px] font-normal text-[#B1B8BD] mt-3">
                              <span className="line-through text-[#ffffff]">
                                {plan.price}
                              </span>
                              <span className="text-[20px] font-light text-[#758690]">
                                {" "}
                                /month{" "}
                              </span>
                              <span className="text-[30px] font-semibold text-white ml-2">
                                FREE
                              </span>
                            </div>

                            <div className="text-[#627079] text-[16px] font-light">
                              {plan.users}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="rounded-lg p-4 mx-4 my-6 flex items-center justify-between border-2 border-[#D9D9D9]/20 rounded-[8.75px]">
                        <div>
                          <div className="flex flex-col gap-1">
                            <div className="text-white text-[15.5px] font-normal">
                              Credits Included
                            </div>
                            <div className="text-[12px] text-[#8A97A0] font-normal">
                              {plan.creditLabel}
                            </div>
                          </div>
                          <div className="text-[#8A97A0] text-[12px] font-normal">
                            {plan.creditPrice}
                          </div>
                        </div>
                        <div className="text-[15.5px] font-extrabold text-white bg-[#595C5D]/20 py-2 px-3 rounded-[7.78px]">
                          {plan.credits}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between flex-1 px-6">
                        <div className="mb-4 space-y-4">
                          {plan.features.map((feature, featureIndex) => (
                            <div
                              key={featureIndex}
                              className="flex items-start gap-3"
                            >
                              <Check className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                              <span className="text-[#838C93] text-[12px]">
                                {feature}
                              </span>
                            </div>
                          ))}
                        </div>
                        {plan.isFree ? (
                          <div className="w-full my-4 flex justify-center">
                            <Button className={`px-16 py-2 text-[14px]`}>
                              {plan.buttonText}
                            </Button>
                          </div>
                        ) : plan.annualText ? (
                          <div className="relative w-full my-4 flex flex-col gap-2 items-end">
                            {/* Glow layer - keep behind buttons */}
                            <div
                              className="absolute -top-10 right-4 flex justify-center items-center opacity-50 h-[100px] w-[100px] z-0"
                              style={{
                                backgroundImage:
                                  "radial-gradient(circle, #0997F6, transparent 75%)",
                                backgroundRepeat: "no-repeat",
                                backgroundPosition: "center",
                                backgroundSize: "300px 300px",
                                filter: "blur(60px)",
                              }}
                            ></div>
                            <div className="relative z-10 text-[16px] font-medium mr-10">
                              {plan.annualPrice}
                              <span
                                className="text-[14px] text-[#ffffff]/60"
                                style={{ fontWeight: "300" }}
                              >
                                /month
                              </span>
                            </div>

                            <div className="relative z-10 w-full flex flex-row justify-between">
                              <Button className="px-2 py-2 text-[14px]">
                                {plan.buttonText}
                              </Button>
                              <SecondaryButton className="px-2 py-2 text-[14px]">
                                {plan.annualText}
                              </SecondaryButton>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full my-4 flex justify-center">
                            <SecondaryButton
                              className={`px-16 py-2 text-[14px]`}
                            >
                              {plan.buttonText}
                            </SecondaryButton>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    key={index}
                    className={`relative ${
                      plan.isFree ? "bg-transparent" : "bg-[#121A1E]"
                    } backdrop-blur-[108.62px] rounded-[16px] pb-4 flex flex-col w-[340px]`}
                  >
                    {plan.isPopular && (
                      <div
                        className="absolute -top-60 -right-40 inset-0 flex justify-center items-center z-10 opacity-50"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle, #0997F6, transparent 75%)",
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "center 225px",
                          backgroundSize: "300px 300px",
                          filter: "blur(60px)",
                        }}
                      ></div>
                    )}

                    {plan.isFree && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          padding: "2px",
                          background:
                            "linear-gradient(to right, #0a8dd1, #0086e4, #107cf3, #556cfb, #8853fa)",
                          borderRadius: "25px",
                          WebkitMask:
                            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                          WebkitMaskComposite: "xor",
                          maskComposite: "exclude",
                          pointerEvents: "none",
                          zIndex: 10,
                        }}
                      />
                    )}
                    <div className="flex items-center justify-between py-4 px-6 bg-[#0E1518] backdrop-blur-[108.62px] rounded-t-[16px]">
                      <h3 className="text-[17.5px] font-bold text-[#D9D9D9]">
                        {plan.name}
                      </h3>
                      {plan.badge &&
                        (plan.isFree ? (
                          <div className="px-3 py-1 flex flex-row gap-2 rounded-full text-[14px] text-[#9D9D9D]/60 font-extrabold flex items-center gap-1">
                            <Calendar size={18} /> {plan.badge}
                          </div>
                        ) : (
                          <span className="relative z-20 inline-block px-3 py-1 rounded-full text-sm font-medium text-white">
                            <span
                              className="absolute inset-0 rounded-[8px] border-[1px] border-transparent bg-gradient-to-r from-[#1489D4] via-[#0E2533] to-[#01558C] p-[1px]"
                              style={{
                                WebkitMask:
                                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                                WebkitMaskComposite: "xor",
                                maskComposite: "exclude",
                              }}
                            ></span>
                            <span className="relative z-10 px-2 py-1 text-[14px] font-extrabold bg-gradient-to-r from-[#1489D4] to-[#87C9F2] bg-clip-text text-transparent">
                              {plan.badge}
                            </span>
                          </span>
                        ))}
                    </div>

                    <div className="pt-3 px-6">
                      {plan.price && (
                        <>
                          <div className="text-[30px] font-normal text-[#B1B8BD] mt-3">
                            {plan.price}
                            <span className="text-[20px] font-light text-[#758690]">
                              {" "}
                              /month{" "}
                            </span>
                          </div>
                          <div className="text-[#627079] text-[16px] font-light">
                            {plan.users}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="rounded-lg p-4 mx-4 my-6 flex items-center justify-between border-2 border-[#D9D9D9]/20 rounded-[8.75px]">
                      <div>
                        <div className="flex flex-col gap-1">
                          <div className="text-white text-[15.5px] font-normal">
                            Credits Included
                          </div>
                          <div className="text-[12px] text-[#8A97A0] font-normal">
                            {plan.creditLabel}
                          </div>
                        </div>
                        <div className="text-[#8A97A0] text-[12px] font-normal">
                          {plan.creditPrice}
                        </div>
                      </div>
                      <div className="text-[15.5px] font-extrabold text-white bg-[#595C5D]/20 py-2 px-3 rounded-[7.78px]">
                        {plan.credits}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between flex-1 px-6">
                      <div className="mb-4 space-y-4">
                        {plan.features.map((feature, featureIndex) => (
                          <div
                            key={featureIndex}
                            className="flex items-start gap-3"
                          >
                            <Check className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                            <span className="text-[#838C93] text-[12px]">
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>
                      {plan.isFree ? (
                        <div className="w-full my-4 flex justify-center">
                          <Button className={`px-16 py-2 text-[14px]`}>
                            {plan.buttonText}
                          </Button>
                        </div>
                      ) : plan.annualText ? (
                        <div className="relative w-full my-4 flex flex-col gap-2 items-end">
                          {/* Glow layer - keep behind buttons */}
                          <div
                            className="absolute -top-10 right-4 flex justify-center items-center opacity-50 h-[100px] w-[100px] z-0"
                            style={{
                              backgroundImage:
                                "radial-gradient(circle, #0997F6, transparent 75%)",
                              backgroundRepeat: "no-repeat",
                              backgroundPosition: "center",
                              backgroundSize: "300px 300px",
                              filter: "blur(60px)",
                            }}
                          ></div>
                          <div className="relative z-10 text-[16px] font-medium mr-10">
                            {plan.annualPrice}
                            <span
                              className="text-[14px] text-[#ffffff]/60"
                              style={{ fontWeight: "300" }}
                            >
                              /month
                            </span>
                          </div>

                          <div className="relative z-10 w-full flex flex-row justify-between">
                            <Button className="px-2 py-2 text-[14px]">
                              {plan.buttonText}
                            </Button>
                            <SecondaryButton className="px-2 py-2 text-[14px]">
                              {plan.annualText}
                            </SecondaryButton>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full my-4 flex justify-center">
                          <SecondaryButton className={`px-16 py-2 text-[14px]`}>
                            {plan.buttonText}
                          </SecondaryButton>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            ))}
          </div>
        </div>

        <div className="min-h-screen flex flex-col items-center justify-center w-full text-white px-6">
          <div className="text-center mb-12">
            <h2 className="text-[20px] font-bold tracking-wide text-[#D9D9D9]">
              Experience The Difference
            </h2>
            <p className="text-[14px] text-[#FFFFFF]/60 mt-2">
              Compare features and find the plan that works for you.
            </p>
          </div>

          <div className="w-full max-w-2xl relative">
            <div className="absolute inset-0 flex z-0">
              <div
                className="w-1/2 h-full absolute right-60 top-12"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at center, #1489D4 20%, transparent 70%)",
                  filter: "blur(80px)",
                  opacity: "30%",
                }}
              />
              <div
                className="w-1/2 h-full absolute right-20 -top-10"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at center, #8853FA 20%, transparent 70%)",
                  filter: "blur(80px)",
                  opacity: "30%",
                }}
              />
            </div>
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="border-b border-gray-700 text-sm uppercase">
                  <th className="py-3 px-4 text-[20px] font-extrabold text-[#ffffff]">
                    Perks
                  </th>
                  {plansTable.map((plan) => (
                    <th
                      key={plan}
                      className="py-3 px-4 text-[20px] font-extrabold text-[#ffffff]"
                    >
                      {plan}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perks.map((perk, index) => (
                  <tr
                    key={perk.name}
                    className={`bg-transparent ${
                      index === perks.length - 1
                        ? "border-none"
                        : "border-b border-[#ffffff]/20"
                    }`}
                  >
                    <td className="py-5 px-4 text-[16px] font-medium ">
                      {perk.name}
                    </td>
                    {perk.values.map((val, i) => (
                      <td
                        key={i}
                        className="py-3 px-4 text-center text-blue-500"
                      >
                        {val ? (
                          <Check className="inline w-4 h-4 text-blue-500" />
                        ) : (
                          <X className="inline w-4 h-4 text-gray-500" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-12 w-full justify-center mt-6 mb-20">
          <div
            className="absolute inset-0 m-auto w-[500px] h-[400px] z-10 opacity-50 pointer-events-none z-0"
            style={{
              backgroundImage:
                "radial-gradient(circle, #8853FA, transparent 75%)",
              backgroundRepeat: "no-repeat",
              backgroundSize: "100%",
              filter: "blur(30px)",
            }}
          ></div>

          <div className="flex flex-col gap-1 items-center mb-4">
            <span className="text-[20px] font-bold">
              Credit Top up packages
            </span>
            <span className="text-[14px] font-normal text-[#ffffff]/80">
              Available for{" "}
              <span className="text-[#ffffff] font-extrabold">Pro</span> and{" "}
              <span className="text-[#ffffff] font-extrabold">Enterprise</span>{" "}
              users after monthly credits are used.
            </span>
          </div>

          <div className="flex flex-row w-full justify-center gap-6">
            {creditData.map((item, index) => (
              <div
                key={item.id}
                onClick={() => setSelectedCreditsOption(index)}
                className={`z-10 w-[250px] cursor-pointer rounded-xl px-6 pt-2 py-7 border-2 transition-all duration-200 ${
                  selectedCreditsOption === index
                    ? "border-[#1189D3]"
                    : "border-[#0E0E0E] hover:border-[#1189D3]"
                }
              ${item.popular ? "bg-transparent" : "bg-[#0E0E0E]"}
              relative`}
              >
                {item.popular && (
                  <span className="absolute right-2 top-2 z-20 inline-block rounded-full text-sm font-medium text-white">
                    <span
                      className="absolute inset-0 rounded-[8px] border-[1px] border-transparent bg-gradient-to-r from-[#1489D4] via-[#0E2533] to-[#01558C] p-[1px]"
                      style={{
                        WebkitMask:
                          "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                        WebkitMaskComposite: "xor",
                        maskComposite: "exclude",
                      }}
                    ></span>
                    <span className="relative z-10 px-3 py-1 text-[10px] font-extrabold bg-gradient-to-r from-[#1489D4] to-[#87C9F2] bg-clip-text text-transparent">
                      Most Popular
                    </span>
                  </span>
                )}
                <div className="flex flex-col gap-14">
                  <div className="flex flex-col gap-0">
                    <span className="mb-2 text-[16px] font-medium text-[#ffffff]/60">
                      {item.type}
                    </span>
                    <span className="text-[42px] font-medium">
                      {item.credits}
                    </span>
                    <span className="text-[16px] font-medium -mt-2">
                      Credits
                    </span>
                    <span className="text-[12px] font-medium text-[#ffffff]/60">
                      ₹{item.creditsPer} / credit
                    </span>
                  </div>
                  <div className="text-[20px] font-medium">${item.price}</div>
                  <div className="absolute right-0 bottom-6 bg-[#1288D3] rounded-l-[5px] text-[16px] font-medium px-6 py-1">
                    Save {item.discount}%
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <SecondaryButton className={"w-60"}>Top-up</SecondaryButton>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
