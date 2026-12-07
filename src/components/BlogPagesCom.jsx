import React, {useEffect, useState, useContext} from 'react';
import {Link} from "react-router-dom";
import {BASE_URL, BASE_URL_PHOTO} from '../utills/constant';
import axios from "axios";
import {useTranslation} from "react-i18next";
import {AppContext} from "../context";
import ReactPaginate from 'react-paginate';
import lazyImage from '../images/training.jpg';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import {useNavigate} from 'react-router-dom';
import Reloading from '../images/pre-loader-1.svg'
import '../index.css';
import PreComLoader from "./PreComLoader";
import Preloader from "./Preloader";
import { toNewLatin, fixUzbekWords } from "../utills/newLatin";

const BlogPagesCom = (props) => {

    const navigate = useNavigate ();
    const [total, setTotal] = useState('');
    const [blogs,setBlogs]=useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const { t } = useTranslation();
    const {getCookie, selectFontBig, selectFontSmall} = useContext(AppContext);

    const myKeysValues = window.location.search;
    const urlParams = new URLSearchParams(myKeysValues);
    const page = urlParams.get('page');
    const [paged, setPaged] = useState(page);

    let limit = 9;

    const getBlogs = async (page) => {
        try{
            setIsLoading(true);
            setError("");

            await axios.get(BASE_URL+"/api/blog/all/"+props.catId+`?page=${page || page == 0 ? page : paged ? paged : 0}&pageSize=${limit}`)
                .then(r=>{
                    // console.log(r.data.totalElements);
                    setTotal(Math.ceil(r.data.totalElements/limit));
                    setBlogs(r.data.object?r.data.object:null);
                    // console.log(total);
                    navigate({
                        pathname: '/blogs/'+props.catId,
                        search: `?page=${page || page == 0 ? page : paged ? paged : 0}`
                    })
                });

            setError("")
        }catch (e){
            setError(e);
        }finally {
            setIsLoading(false);
        }
    }
    useEffect(() => {
        (async () => {
            await getBlogs();
            setPaged(page);
        })();
    }, [props.catId]);

    const handlerPageClick = async (data) => {
        let page = (data.selected ? data.selected : 0);
        getBlogs(page);
        window.scrollTo({top: 100, behavior:'smooth'});
        localStorage.setItem('activ', data.selected);
    }

    // console.log(localStorage.getItem('activ'))

    if(blogs?.length > 0 && blogs !== null){
        return (
            <div className="bg-light-white pb-5" id="up" style={{display:'block !important'}}>
                <div className="subheader section-padding">
                    <div className="container">
                        <div className="row">
                            <div className="col-lg-6">
                                <div className="breadcrumb-wrapper">
                                    <div className="page-title">
                                        <h1 className="text-theme fw-500 text-justify">
                                            {blogs[0] && getCookie?.i18next === "en" ? fixUzbekWords(blogs[0]?.category?.name_en, "en") :
                                                blogs[0] && getCookie?.i18next === "oz" ? toNewLatin(blogs[0]?.category?.name_oz) :
                                                    blogs[0] && getCookie?.i18next === "uz" ? fixUzbekWords(blogs[0]?.category?.name_uz, "uz") :
                                                        blogs[0] && getCookie?.i18next === "ru" ? fixUzbekWords(blogs[0]?.category?.name_ru, "ru") : ""}
                                        </h1>
                                    </div>
                                    <ul className="custom breadcrumb">
                                        <li className={selectFontBig ? "fs-26" : selectFontSmall ? "" : "fs-20"}>
                                            <Link to="/">{t("BlogPageCom.home")}</Link>
                                        </li>
                                        <li className={selectFontBig ? "fs-26 active" : selectFontSmall ? "active" : "fs-20 active"}>
                                            {blogs[0] && getCookie?.i18next === "en" ? fixUzbekWords(blogs[0]?.category?.name_en, "en") :
                                                blogs[0] && getCookie?.i18next === "oz" ? toNewLatin(blogs[0]?.category?.name_oz) :
                                                    blogs[0] && getCookie?.i18next === "uz" ? fixUzbekWords(blogs[0]?.category?.name_uz, "uz") :
                                                        blogs[0] && getCookie?.i18next === "ru" ? fixUzbekWords(blogs[0]?.category?.name_ru, "ru") : ""}
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="container section-padding" >
                    {isLoading && <PreComLoader/>}
                    {!isLoading && !error &&
                    <div className="row">
                        {blogs && blogs?.map((texts, index) =>
                            <div className="col-lg-4 col-md-6 col-sm-12" key={index}>
                                <div className="card blogsCard">
                                    <div className='blogsImagePar'>
                                        <LazyLoadImage
                                            src={BASE_URL_PHOTO + texts?.mainImage?.hashId}
                                            placeholderSrc={lazyImage}
                                            className="card-img-top blogsImage"
                                            alt="imagePhoto"
                                            effect='blur'
                                            width="100%"/>
                                    </div>
                                    <div className="post-date">
                                        <p className="post-data-a">
                                            {new Date(texts?.publishDate)?.toLocaleString("ru-Ru", {day:'numeric', month:'numeric', year:'numeric'})}
                                        </p>
                                    </div>
                                    <div className="blogCats">
                                        <p className="cats-office m-0">
                                            {getCookie?.i18next === "en" ? fixUzbekWords(blogs[0]?.category?.name_en, "en") :
                                                getCookie?.i18next === "oz" ? toNewLatin(blogs[0]?.category?.name_oz) :
                                                    getCookie?.i18next === "uz" ? fixUzbekWords(blogs[0]?.category?.name_uz, "uz") : fixUzbekWords(blogs[0]?.category?.name_ru, "ru")}
                                        </p>
                                    </div>
                                    <div className="card-body blogsBody">
                                        <h5 className={selectFontBig ? "fs-26 card-title" : selectFontSmall ? "card-title" : "fs-20 card-title"}>
                                            {getCookie?.i18next === "en" ? fixUzbekWords(texts?.title_en, "en") :
                                                getCookie?.i18next === "oz" ? toNewLatin(texts?.title_oz) :
                                                    getCookie?.i18next === "uz" ? fixUzbekWords(texts?.title_uz, "uz") : fixUzbekWords(texts?.title_ru, "ru")}
                                        </h5>
                                        <div className={selectFontBig ? "fs-26 card-text cardText" : selectFontSmall ? "card-text cardText" : "fs-20 card-text cardText"}>
                                            {getCookie?.i18next === "en" ? fixUzbekWords(texts?.anons_en, "en") :
                                                getCookie?.i18next === "oz" ? toNewLatin(texts?.anons_oz) :
                                                    getCookie?.i18next === "uz" ? fixUzbekWords(texts?.anons_uz, "uz") :fixUzbekWords(texts?.anons_ru, "ru")}
                                        </div>
                                    </div>
                                    <div className="post-link d-flex justify-content-between w-100" style={{padding:'1.25rem'}}>
                                        <Link to={`/blogs/${props.catId}/${texts?.id}`}
                                              className={selectFontBig ? "link-btn text-custom-blue fw-600 fs-26" : selectFontSmall ? "link-btn text-custom-blue fw-600 fs-14" : "link-btn text-custom-blue fw-600 fs-20"}
                                        >{t("BlogPageCom.readMore")}</Link>
                                        <p className={selectFontBig ? "fs-26 text-light-white" : selectFontSmall ? "text-light-white" : "fs-20 text-light-white"}>
                                            <i className="fas fa-street-view"></i>
                                            <span className="pl-1">{texts?.view_count}</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    }
                    {error && <div className="loader-box">
                        <p className="errorColor">⛔ Что-то пошло не так!</p>
                    </div>}
                </div>

                <ReactPaginate
                    previousLabel={t("Pagination.previous")}
                    nextLabel={t("Pagination.next")}
                    breakLabel={'...'}
                    pageCount={total}
                    marginPagesDisplayed={2}
                    pageRangeDisplayed={3}
                    onPageChange={handlerPageClick}
                    forcePage={paged}
                    renderOnZeroPageCount={null}
                    containerClassName={'pagination justify-content-center'}
                    pageClassName={'page-item'}
                    pageLinkClassName={selectFontBig ? 'fs-26 page-link' : selectFontSmall ? 'page-link' : 'fs-20 page-link'}
                    previousClassName={'page-item'}
                    previousLinkClassName={selectFontBig ? 'fs-26 page-link' : selectFontSmall ? 'page-link' : 'fs-20 page-link'}
                    nextClassName={'page-item'}
                    nextLinkClassName={selectFontBig ? 'fs-26 page-link' : selectFontSmall ? 'page-link' : 'fs-20 page-link'}
                    breakClassName={'page-item'}
                    breakLinkClassName={'page-link'}
                    activeClassName={'active'}
                />

            </div>
        );
    } else {
        return (
            <Preloader/>
        )
    }
}
export default BlogPagesCom