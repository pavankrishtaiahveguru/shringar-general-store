import Categories from "@/components/home/Categories";
import Hero from "@/components/home/Hero";
import Products from "@/components/home/Products";
import React from "react";

const page = () => {
  return (
    <>
      <Hero />
      <Categories />
      <Products />
    </>
  );
};

export default page;
