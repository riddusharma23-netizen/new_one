"use client";

import Link from "next/link";
import Image from "next/image";

import {
  MapPin,
  Phone,
  Mail,
  Clock3,
} from "lucide-react";

const contacts = [
  {
    icon: MapPin,
    title: "Office Address",
    content: [
      "Jamo Aligarh",
      " (Aligarh), U.P.",
    ],
  },
  {
    icon: Phone,
    title: "Call Us",
    content: ["+91 8057494951"],
  },
  {
    icon: Mail,
    title: "Email Us",
    content: ["cdicjamo@gmail.com"],
  },
  {
    icon: Clock3,
    title: "Open Time",
    content: ["Mon - Sat (5:00AM - 05:30PM)"],
  },
];

export default function ContactSection() {
  return (
    <main className="relative overflow-hidden">

      {/* Background Glow */}
      <div
        className="
        absolute
        top-[-250px]
        left-1/2
        -translate-x-1/2

        w-[700px]
        md:w-[900px]

        h-[700px]
        md:h-[900px]

        rounded-full

        bg-gradient-to-r
       from-[#B60F17]
        via-[#FF6A00]
        to-[#F8F000]

        opacity-10
        blur-[180px]

        pointer-events-none
        "
      />

      {/* HERO */}
      <section
        className="
        relative
        overflow-hidden
        py-20
        md:py-28
        "
      >
        {/* BG */}
        <div className="absolute inset-0">

          <Image
            src="/school.jpg"
            alt="background"
            fill
            priority
            className="object-cover opacity-30"
          />

          <div className="absolute inset-0 bg-[#B70F17]/70" />

          <div
            className="
            absolute
            inset-0

            bg-gradient-to-r
            from-blue-950/80
            via-blue-900/40
            to-transparent
            "
          />
        </div>

        <div
          className="
          relative

          max-w-[1450px]
          mx-auto

          px-6
          lg:px-10
          "
        >
          <div
            className="
            grid
            lg:grid-cols-2
            gap-14

            items-center
            "
          >
            {/* LEFT */}
            <div className="text-white">

              <span
                className="
                inline-flex
                px-5
                py-2

                rounded-full

                bg-white/15
                backdrop-blur
                "
              >
                ABOUT OUR SCHOOL
              </span>

              <h1
                className="
                mt-7

                text-3xl
                sm:text-5xl
                lg:text-6xl

                

                leading-tight
                "
              >
                Building
                <span className="text-[#B70F17]">
                  {" "}Future
                </span>

                <br />

                Through Education
              </h1>

             
            </div>

            {/* RIGHT */}
            <div className="flex justify-center">

              <div
                className="
                w-full
                max-w-[560px]

                p-[8px]

                rounded-[34px]

                bg-gradient-to-r
               from-[#B60F17]
        via-[#FF6A00]
        to-[#F8F000]
                "
              >
                <div
                  className="
                  relative

                  h-[260px]
                  sm:h-[340px]
                  md:h-[420px]

                  rounded-[28px]

                  overflow-hidden
                  "
                >
                  <Image
                    src="/images/homehero/SCHOOL.jpg"
                    alt="school"
                    fill
                    className="object-cover"
                  />

                  <div className="absolute inset-0 bg-[#FF4500]/20" />
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

{/* CONTACT SECTION */}

<section className="py-20">

  <div className="max-w-[1400px] mx-auto px-5">

    <div
      className="
      grid
      grid-cols-1
      sm:grid-cols-2
      xl:grid-cols-4

      gap-8
      "
    >
      {contacts.map((item, i) => {
        const Icon = item.icon;

        return (
          <div
            key={i}
            className="
            group
            relative

            overflow-hidden

            rounded-[28px]

            bg-white

            p-10

            text-center

            border
            border-[#D85D00]/20

            shadow-[0_12px_40px_rgba(7,47,96,.12)]

            transition-all
            duration-500

            hover:-translate-y-4
            hover:shadow-[0_20px_60px_rgba(216,93,0,.18)]
            "
          >

            {/* Hover Overlay */}
            <div
              className="
              absolute
              inset-0

              bg-gradient-to-b

              from-transparent
              via-[#D85D00]/5
              to-[#9f1f12]/10

              opacity-0

              group-hover:opacity-100

              duration-500
              "
            />

            {/* ICON */}
            <div
              className="
              relative

              mx-auto
              mb-8

              h-[95px]
              w-[95px]

              rounded-full

              bg-gradient-to-r
                  from-[#B60F17]
to-[#FF6A00] 

              flex
              items-center
              justify-center

              duration-700

              group-hover:rotate-[360deg]
              "
            >

              <div
                className="
                h-[72px]
                w-[72px]

                rounded-full

                bg-[#F8F000]

                flex
                items-center
                justify-center
                "
              >
                <Icon
                  size={38}
                  className="text-[#B60F17]"
                />
              </div>

            </div>

            {/* TITLE */}
            <h3
              className="
              relative

              text-[24px]

              font-black

              text-[#072F60]

              mb-5

              duration-300

              group-hover:text-[#B60F17]
              "
            >
              {item.title}
            </h3>

            {/* CONTENT */}
            <div
              className="
              relative

              space-y-2
              "
            >
              {item.content.map((line) => (
                <p
                  key={line}
                  className="
                  text-gray-600

                  leading-8
                  "
                >
                  {line}
                </p>
              ))}
            </div>

            {/* Bottom Accent */}
            <div
              className="
              absolute

              bottom-0
              left-0

              h-[6px]
              w-full

              bg-gradient-to-r
             from-[#B60F17]
        via-[#FF6A00]
        to-[#F8F000]

              scale-x-0

              origin-left

              group-hover:scale-x-100

              duration-500
              "
            />

          </div>
        );
      })}
    </div>

  </div>

</section>


{/* ================= CONTACT FORM SECTION ================= */}

<section className="bg-gradient-to-b from-white to-[#FFF9F3] px-4 py-12 sm:px-6 lg:py-16">

  <div className="mx-auto max-w-[1350px] overflow-hidden rounded-[28px] border border-[#B60F17]/15 bg-white shadow-[0_15px_50px_rgba(182,15,23,0.08)]">

    <div className="grid grid-cols-1 lg:grid-cols-2">

      {/* ================= LEFT IMAGE ================= */}

      <div className="relative min-h-[320px] overflow-hidden lg:min-h-[600px]">

        <Image
          src="/contact-illustration.jpg"
          alt="Champi Devi Inter College"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />

        {/* Image Overlay */}

        <div className="absolute inset-0 bg-gradient-to-t from-[#430609]/90 via-black/10 to-transparent" />

        {/* School Name */}

        <div className="absolute left-6 top-6 rounded-full border border-white/30 bg-white/20 px-5 py-2 text-sm font-semibold text-white backdrop-blur-md">

          Champi Devi Inter College

        </div>

        {/* Image Content */}

        <div className="absolute bottom-0 left-0 right-0 p-7 md:p-10">

          <div className="mb-5 h-1 w-16 rounded-full bg-[#F8F000]" />

          <h3 className="text-3xl font-bold leading-tight text-white md:text-4xl">

            Connecting Today,

            <span className="mt-2 block text-[#F8F000]">
              Building Tomorrow.
            </span>

          </h3>

          <p className="mt-4 max-w-md text-sm leading-7 text-white/90 md:text-base">

            Every great journey begins with a conversation.
            Connect with us to explore a brighter future.

          </p>

        </div>

      </div>

      {/* ================= RIGHT FORM ================= */}

      <div className="relative p-6 sm:p-9 lg:p-12">

        {/* Background Decoration */}

        <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-[#F8F000]/10 blur-3xl" />

        {/* Heading */}

        <div className="relative">

          <span className="inline-flex items-center gap-2 rounded-full border border-[#B60F17]/10 bg-[#FFFBE0] px-5 py-2 text-xs font-bold tracking-widest text-[#B60F17]">

            <span className="h-2 w-2 rounded-full bg-[#B60F17]" />

            CONTACT US

          </span>

          <h2 className="mt-5 text-3xl font-bold text-[#222] md:text-4xl">

            Get In <span className="text-[#B60F17]">Touch</span>

          </h2>

          {/* Divider */}

          <div className="mt-4 flex items-center gap-2">

            <span className="h-1 w-12 rounded-full bg-[#B60F17]" />

            <span className="h-1 w-5 rounded-full bg-[#FF6A00]" />

            <span className="h-1 w-2 rounded-full bg-[#F8F000]" />

          </div>

          <p className="mt-4 text-[15px] leading-7 text-gray-600">

            Have questions about admissions, academics or school
            facilities? We would love to hear from you.

          </p>

        </div>

        {/* ================= FORM ================= */}

        <form
          className="relative mt-7 space-y-5"
          onSubmit={(event) => event.preventDefault()}
        >

          {/* Name And Email */}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>

              <label
                htmlFor="contact-name"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Full Name <span className="text-[#B60F17]">*</span>
              </label>

              <input
                id="contact-name"
                name="name"
                type="text"
                placeholder="Enter your name"
                required
                className="h-[52px] w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm outline-none transition-all duration-300 focus:border-[#B60F17] focus:bg-white focus:ring-4 focus:ring-[#B60F17]/5"
              />

            </div>

            <div>

              <label
                htmlFor="contact-email"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Email Address <span className="text-[#B60F17]">*</span>
              </label>

              <input
                id="contact-email"
                name="email"
                type="email"
                placeholder="Enter your email"
                required
                className="h-[52px] w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm outline-none transition-all duration-300 focus:border-[#B60F17] focus:bg-white focus:ring-4 focus:ring-[#B60F17]/5"
              />

            </div>

          </div>

          {/* Phone And Subject */}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>

              <label
                htmlFor="contact-phone"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Phone Number
              </label>

              <input
                id="contact-phone"
                name="phone"
                type="tel"
                placeholder="Enter phone number"
                className="h-[52px] w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm outline-none transition-all duration-300 focus:border-[#B60F17] focus:bg-white focus:ring-4 focus:ring-[#B60F17]/5"
              />

            </div>

            <div>

              <label
                htmlFor="contact-subject"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Subject <span className="text-[#B60F17]">*</span>
              </label>

              <select
                id="contact-subject"
                name="subject"
                defaultValue=""
                required
                className="h-[52px] w-full cursor-pointer rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-600 outline-none transition-all duration-300 focus:border-[#B60F17] focus:bg-white focus:ring-4 focus:ring-[#B60F17]/5"
              >

                <option value="" disabled>Select subject</option>
                <option value="admission">Admission Enquiry</option>
                <option value="academic">Academic Enquiry</option>
                <option value="fees">Fee Enquiry</option>
                <option value="result">Result Enquiry</option>
                <option value="general">General Enquiry</option>
                <option value="other">Other</option>

              </select>

            </div>

          </div>

          {/* Message */}

          <div>

            <label
              htmlFor="contact-message"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Your Message <span className="text-[#B60F17]">*</span>
            </label>

            <textarea
              id="contact-message"
              name="message"
              rows={4}
              placeholder="Write your message here..."
              required
              className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm outline-none transition-all duration-300 focus:border-[#B60F17] focus:bg-white focus:ring-4 focus:ring-[#B60F17]/5"
            />

          </div>

          {/* Submit Button */}

          <button
            type="submit"
            className="group inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#F8F000] px-8 py-3.5 font-semibold text-[#B60F17] shadow-md transition-all duration-300 hover:-translate-y-1 hover:bg-[#B60F17] hover:text-[#F8F000] hover:shadow-[0_10px_25px_rgba(182,15,23,0.2)] sm:w-auto"
          >

            Send Message

            <span className="text-xl transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>

          </button>

        </form>

      </div>

    </div>

  </div>

</section>


    </main>
  );
}