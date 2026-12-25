import Categories from "@/components/home/Categories";
import Hero from "@/components/home/Hero";
import InstagramReels from "@/components/home/InstagramReels";
import OurStore from "@/components/home/OurStore";
import Products from "@/components/home/Products";
import Reviews from "@/components/home/Reviews";
import storeData from "@/data/storeData";
import React from "react";

const page = () => {
  return (
    <>
      <Hero />
      <Categories />
      <Products />
      <Reviews />
      <InstagramReels />
      <OurStore store={storeData} />
    </>
  );
};

export default page;
