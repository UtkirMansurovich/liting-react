import React from 'react';
import Header from "../components/Header/Header";
import StartFooter from '../components/StartFooter';
import SearchPageCom from '../components/SearchPageCom';

function SearchPage() {
  
  return (
    <div>
        <Header/>
        <SearchPageCom/>
        <StartFooter/>
    </div>
  )
}

export default SearchPage;