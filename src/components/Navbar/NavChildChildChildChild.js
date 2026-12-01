import React, {useState} from 'react';
import {Link} from "react-router-dom";
import { toNewLatin, fixUzbekWords } from "../../utills/newLatin";

const NavChildChildChildChild = ({lastChild, getCookie, setToggle, handlerTop, selectFontBig, selectFontSmall}) => {

  const closeTogChildChildChild = () => {
    if (lastChild?.type === "PAGE" || lastChild?.type === "BLOGS") setToggle(false);
  }

    return(
        <li onClick={closeTogChildChildChild} className="menu-item">
            <Link to={lastChild?.type === 'PAGE' 
                        ? "/page/:id" 
                        : lastChild?.type === "BLOGS" 
                        ? "/blogs" 
                        : lastChild?.type === "PARENT" 
                        ? "#"
                        : "" }
                        className={selectFontBig ? "fs-26 text-theme" : selectFontSmall ? 'text-theme' : 'fs-20 text-theme'} onClick={handlerTop}>
                {getCookie?.i18next === 'en' ? fixUzbekWords(lastChild?.name_en, "en") :
                    getCookie?.i18next === 'uz' ? fixUzbekWords(lastChild?.name_uz, "uz") :
                        getCookie?.i18next === 'oz' ? toNewLatin(lastChild?.name_oz) : fixUzbekWords(lastChild?.name_ru, "ru") }
            </Link>
        </li>
    )
}

export default NavChildChildChildChild