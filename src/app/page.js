import Categories from "@/components/home/Categories";
import Hero from "@/components/home/Hero";
import InstagramReels from "@/components/home/InstagramReels";
import Products from "@/components/home/Products";
import Reviews from "@/components/home/Reviews";
import instagramReels from "@/data/instagramReels";
import React from "react";

const page = () => {
  return (
    <>
      <Hero />
      <Categories />
      <Products />
      <Reviews />
      <InstagramReels reels={instagramReels} />
    </>
  );
};

export default page;
