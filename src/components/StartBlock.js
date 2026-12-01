import React, {useContext} from "react";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Slider from 'react-slick';
import {AppContext} from "../context";
import {BASE_URL_PHOTO} from "../utills/constant";
import {Link} from 'react-router-dom';
import {useTranslation} from "react-i18next";
import lazyImage from "../images/training.jpg";
import {LazyLoadImage} from "react-lazy-load-image-component";
import { toNewLatin, fixUzbekWords } from "../utills/newLatin";

function SampleNextArrow(props){
    const { className, style, onClick } = props;
    return(
        <div
            className={className}
            style={{...style, display:'block', right:"-50px"}}
            onClick={onClick}
        > </div>
    );
}

function SamplePrevArrow(props){
    const { className, style, onClick } = props;
    return(
        <div
            className={className}
            style={{...style, display:'block', left:"-70px"}}
            onClick={onClick}
        > </div>
    );
}

const StartBlock = () => {
    const {allBlogs, getCookie, selectFontBig, selectFontSmall} = useContext(AppContext);

    
        const settings = {
            infinite: true,
            slidesToShow: 3,
            slidesToScroll: 1,
            autoplay: true,
            autoplaySpeed: 3000,
            speed: 1500,
            pauseOnHover: true,
            nextArrow: <SampleNextArrow/>,
            prevArrow: <SamplePrevArrow/>,
            initialSlide: 0,
            responsive:[
                {
                    breakpoint:1024,
                    settings:{
                        slidesToShow: 2,
                        slidesToScroll:1,
                        initialSlide: 2,
                    }
                },
                {
                    breakpoint:600,
                    settings:{
                        slidesToShow: 1,
                        slidesToScroll: 1,
                        initialSlide: 1,
                    }
                },
            ]
        };
        const { t } = useTranslation();
        return(
            <section className="section-padding section-padding bg-light-white our-history bg-light-white our_articles">
                <div className="container">
                    <div className="section-header">
                        <div className="section-heading">
                            {/*<h5 className="text-custom-blue wow fadeInUp" data-wow-duration="1s" data-wow-delay="0.3s">{t("StartBlock.ourBlock")}</h5>*/}
                            <h3 className="text-theme fw-700">
                                {t("StartBlock.ourBlock")}
                                {/*{t("StartBlock.title")}*/}
                            </h3>
                        </div>
                        <div className="section-description">
                            <p className={selectFontBig ? "fs-26 text-light-white" : selectFontSmall ? "text-light-white" : "fs-20 text-light-white"}>{t("StartBlock.text")}</p>
                        </div>
                    </div>
                    <Slider {...settings}>
                            {allBlogs && allBlogs.map((slides, index) =>
                               <div key={index} className="sliderBlockContainer">
                                   <div className="sliderBlockContainerChild">
                                       <div className="slidesOurBlockImgBox">
                                           <LazyLoadImage
                                               src={BASE_URL_PHOTO + slides?.mainImage?.hashId}
                                               placeholderSrc={lazyImage}
                                               className="slidesOurBlockImg"
                                               alt="imagePhoto"
                                               effect='blur'
                                               width="100%"/>
                                       </div>
                                       <div className="post-date">
                                           <p className="post-data-a">
                                               {new Date(slides?.publishDate)?.toLocaleString("ru-Ru", {day:'numeric', month:'numeric', year:'numeric'})}
                                           </p>
                                       </div>
                                       <div>
                                           <div>
                                               <div className="cats">
                                                   <Link to={/blogs/+slides.category.id} className="cats-office">{
                                                       getCookie.i18next === "en" ? fixUzbekWords(slides?.category?.name_en, "en")?.slice(0,20) :
                                                           getCookie.i18next === "uz" ? fixUzbekWords(slides?.category?.name_uz, "uz")?.slice(0, 20) :
                                                               getCookie.i18next === "oz" ? toNewLatin(slides?.category?.name_oz)?.slice(0, 20) : fixUzbekWords(slides?.category?.name_ru, "ru")?.slice(0, 20)
                                                   }...</Link>
                                                   {/*<a href="#" className="cats-rent">{slides.rent}</a>*/}
                                               </div>
                                           </div>
                                           <div className="post-title-parent">
                                               <h2 className={selectFontBig ? "fs-26 post-title" : selectFontSmall ? "post-title" : 'fs-20 post-title'}>
                                                   <Link to={/blogs/+slides.category.id+'/'+slides.id} href="#" className="text-theme">{
                                                        getCookie.i18next === "en" ? fixUzbekWords(slides?.title_en, "en") :
                                                            getCookie.i18next === "uz" ? fixUzbekWords(slides?.title_uz, "uz") :
                                                                getCookie.i18next === "oz" ? toNewLatin(slides?.title_oz) : fixUzbekWords(slides?.title_ru, "ru")
                                                   }</Link>
                                               </h2>
                                               <p className={selectFontBig ? "fs-26 text-light-white no-margin" : selectFontSmall ? "text-light-white no-margin" : "fs-20 text-light-white no-margin"}>{
                                                    getCookie.i18next === "en" ? fixUzbekWords(slides?.anons_en, "en") :
                                                        getCookie.i18next === "uz" ? fixUzbekWords(slides?.anons_uz, "uz") :
                                                            getCookie.i18next === "oz" ? toNewLatin(slides?.anons_oz) : fixUzbekWords(slides?.anons_ru, "ru")
                                               }</p>
                                           </div>
                                           <div className="blog-footer-meta bg-custom-white padding-20">
                                               <div className="post-link d-flex justify-content-between w-100">
                                                   <Link to={/blogs/+slides.category.id+'/'+slides.id} className={selectFontBig ? "fs-26 link-btn text-custom-blue fw-600" : selectFontSmall ? "link-btn text-custom-blue fw-600 fs-14" : "fs-20 link-btn text-custom-blue fw-600"}>{t("StartBlock.readMore")}</Link>
                                                   <p className={selectFontBig ? "fs-26 text-light-white" : selectFontSmall ? "text-light-white" : "fs-20 text-light-white"}>
                                                       <i className="fas fa-street-view"></i>
                                                       <span className="pl-1">{slides?.view_count}</span>
                                                   </p>
                                               </div>
                                           </div>
                                       </div>
                                   </div>
                               </div>
                            )}
                    </Slider>
                </div>
            </section>
        )
}
export default StartBlock

